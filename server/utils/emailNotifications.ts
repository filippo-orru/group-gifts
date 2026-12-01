import { Types, type Document } from 'mongoose';
import type { DbEmailNotifications, DbGroup, DbGroupMember } from '~/server/models/groups.schema';
import type { ChatChannelDigest, WishlistItemChange, WishlistUpdate } from './emailTemplates';
import type { DbQuestion } from '~/server/models/questions.schema';

const MESSAGES_PER_CHANNEL = 3;
const MAX_MESSAGE_LENGTH = 200;

type GroupDocument = DbGroup & Document<Types.ObjectId>;

export const appUrl = (locale: string, path: string): string => {
  const baseUrl = getEmailConfig().baseUrl.replace(/\/$/, '');
  // English is the default locale and has no path prefix
  return `${baseUrl}${locale === 'en' ? '' : `/${locale}`}${path}`;
};

export const unsubscribeUrl = (token: string): string =>
  `${getEmailConfig().baseUrl.replace(/\/$/, '')}/api/notifications/email/unsubscribe?token=${encodeURIComponent(token)}`;

const truncate = (text: string, length: number): string =>
  text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;

// Chat message dates are set by the client, so the server-generated ObjectId timestamp is used instead.
// It has second precision, so the boundaries are rounded down to full seconds.
const objectIdAt = (date: Date): Types.ObjectId =>
  Types.ObjectId.createFromTime(Math.floor(date.getTime() / 1000));

const floorToSecond = (date: Date): Date =>
  new Date(Math.floor(date.getTime() / 1000) * 1000);

const getWishlistUpdate = (member: DbGroupMember): WishlistUpdate | null => {
  const previous = member.pendingWishlistChange!.previousItems;

  const items: WishlistItemChange[] = member.wishlist.flatMap((c): WishlistItemChange[] => {
    const p = previous.find(p => p.id === c.id);
    if (!p) {
      return [{ name: c.name, status: 'added' }];
    }
    if (p.name !== c.name) {
      return [{ name: p.name, status: 'removed' }, { name: c.name, status: 'added' }];
    }
    return [{ name: c.name, status: 'unchanged' }];
  });
  previous
    .filter(p => !member.wishlist.some(c => c.id === p.id))
    .forEach(p => items.push({ name: p.name, status: 'removed' }));

  if (items.every(item => item.status === 'unchanged')) {
    return null;
  }

  return { memberName: member.name, items };
};

interface ChatDigest {
  channels: ChatChannelDigest[];
  coveredUntil: Date;
}

/** Returns null if no digest is due yet. */
const getChatDigest = async (
  group: GroupDocument,
  recipient: DbGroupMember,
  settings: DbEmailNotifications,
  now: Date,
): Promise<ChatDigest | null> => {
  const config = getEmailConfig();
  if (settings.lastChatDigestAt &&
    now.getTime() - settings.lastChatDigestAt.getTime() < config.chatDigestIntervalMinutes * 60_000) {
    return null;
  }

  const coveredUntil = floorToSecond(now);
  const messages = await MongoMessages.find({
    _id: { $gte: objectIdAt(settings.chatNotifiedUntil), $lt: objectIdAt(coveredUntil) },
    groupId: group.id,
    memberId: { $ne: recipient.id }, // The recipient can't see the chat about their own gifts
  }).sort({ _id: 1 }).exec();

  if (messages.length === 0) {
    return null;
  }

  // Wait until the conversation has settled down
  const newestMessageAt = messages[messages.length - 1]._id.getTimestamp();
  if (now.getTime() - newestMessageAt.getTime() < config.quietPeriodMinutes * 60_000) {
    return null;
  }

  const channels: ChatChannelDigest[] = [];
  for (const channelMember of group.members) {
    const channelMessages = messages.filter(m => m.memberId === channelMember.id);
    // If the recipient wrote in the chat, they have read everything before their message
    const lastOwnIndex = channelMessages.findLastIndex(m => m.authorId === recipient.id);
    const unread = channelMessages.slice(lastOwnIndex + 1);
    if (unread.length === 0) {
      continue;
    }

    channels.push({
      memberName: channelMember.name,
      messageCount: unread.length,
      latestMessages: unread.slice(-MESSAGES_PER_CHANNEL).map(m => ({
        authorName: group.members.find(a => a.id === m.authorId)?.name ?? '?',
        content: truncate(m.content, MAX_MESSAGE_LENGTH),
      })),
    });
  }

  return { channels, coveredUntil };
};

const processGroup = async (group: GroupDocument, now: Date): Promise<number> => {
  const quietPeriodMs = getEmailConfig().quietPeriodMinutes * 60_000;
  const readyWishlistChanges = group.members.filter(m =>
    m.pendingWishlistChange && now.getTime() - m.pendingWishlistChange.lastEditAt.getTime() >= quietPeriodMs);
  const failedWishlistMemberIds = new Set<string>();
  let sentCount = 0;

  for (const recipient of group.members) {
    const settings = recipient.emailNotifications;
    if (!settings) {
      continue;
    }

    const wishlistChanges = readyWishlistChanges.filter(m => m.responsibleMemberId === recipient.id && m.id !== recipient.id);
    const wishlistUpdates = wishlistChanges
      .map(getWishlistUpdate)
      .filter((u): u is WishlistUpdate => u !== null);
    const chatDigest = await getChatDigest(group, recipient, settings, now);
    const chatChannels = chatDigest?.channels ?? [];

    if (wishlistUpdates.length > 0 || chatChannels.length > 0) {
      const email = renderNotificationEmail({
        locale: settings.locale,
        recipientName: recipient.name,
        groupName: group.name,
        groupUrl: appUrl(settings.locale, `/groups/${group.id}`),
        unsubscribeUrl: unsubscribeUrl(settings.unsubscribeToken),
        wishlistUpdates,
        chatChannels,
      });

      try {
        await sendEmail({
          to: settings.address,
          unsubscribeUrl: unsubscribeUrl(settings.unsubscribeToken),
          ...email,
        });
        sentCount++;
      } catch (error) {
        console.error(`Failed to send notification email for member ${recipient.id} in group ${group.id}`, error);
        wishlistChanges.forEach(m => failedWishlistMemberIds.add(m.id));
        continue;
      }
    }

    if (chatDigest) {
      await MongoGroups.updateOne(
        { _id: group._id, 'members.id': recipient.id },
        {
          $set: {
            'members.$.emailNotifications.chatNotifiedUntil': chatDigest.coveredUntil,
            ...(chatChannels.length > 0 ? { 'members.$.emailNotifications.lastChatDigestAt': now } : {}),
          },
        },
      ).exec();
    }
  }

  for (const member of readyWishlistChanges) {
    if (failedWishlistMemberIds.has(member.id)) {
      continue;
    }
    // Only clear the change if the wishlist wasn't edited again in the meantime
    await MongoGroups.updateOne(
      {
        _id: group._id,
        members: { $elemMatch: { id: member.id, 'pendingWishlistChange.lastEditAt': member.pendingWishlistChange!.lastEditAt } },
      },
      { $set: { 'members.$.pendingWishlistChange': null } },
    ).exec();
  }

  return sentCount;
};

export const sendPendingEmailNotifications = async (now = new Date()): Promise<void> => {
  const groups = await MongoGroups.find({
    members: {
      $elemMatch: {
        $or: [
          { emailNotifications: { $type: 'object' } },
          { pendingWishlistChange: { $type: 'object' } },
        ],
      },
    },
  }).exec();

  let sentCount = 0;
  for (const group of groups) {
    try {
      sentCount += await processGroup(group, now);
    } catch (error) {
      console.error(`Failed to process email notifications for group ${group.id}`, error);
    }
  }

  if (sentCount > 0) {
    console.log(`Sent ${sentCount} notification email(s)`);
  }
};

/** Emails the member a question was asked to, right away */
export const sendQuestionEmail = async (group: GroupDocument, question: DbQuestion): Promise<void> => {
  const recipient = group.members.find(m => m.id === question.memberId);
  const settings = recipient?.emailNotifications;
  if (!recipient || !settings || !isEmailConfigured()) {
    return;
  }

  try {
    await sendEmail({
      to: settings.address,
      unsubscribeUrl: unsubscribeUrl(settings.unsubscribeToken),
      ...renderQuestionEmail({
        locale: settings.locale,
        recipientName: recipient.name,
        groupName: group.name,
        unsubscribeUrl: unsubscribeUrl(settings.unsubscribeToken),
        question: question.question,
        answerUrl: appUrl(settings.locale, `/answer/${question.accessToken}`),
      }),
    });
  } catch (error) {
    console.error(`Failed to send question email for member ${recipient.id} in group ${group.id}`, error);
  }
};

/** Emails the member who asked a question that it was answered, right away */
export const sendAnswerEmail = async (group: GroupDocument, question: DbQuestion): Promise<void> => {
  const asker = group.members.find(m => m.id === question.askerId);
  const answerer = group.members.find(m => m.id === question.memberId);
  const settings = asker?.emailNotifications;
  if (!asker || !answerer || !settings || !question.answer || !isEmailConfigured()) {
    return;
  }

  try {
    await sendEmail({
      to: settings.address,
      unsubscribeUrl: unsubscribeUrl(settings.unsubscribeToken),
      ...renderAnswerEmail({
        locale: settings.locale,
        recipientName: asker.name,
        groupName: group.name,
        unsubscribeUrl: unsubscribeUrl(settings.unsubscribeToken),
        question: question.question,
        memberName: answerer.name,
        answer: question.answer,
        memberUrl: appUrl(settings.locale, `/groups/${group.id}/members/${answerer.id}/gifts`),
      }),
    });
  } catch (error) {
    console.error(`Failed to send answer email for member ${asker.id} in group ${group.id}`, error);
  }
};
