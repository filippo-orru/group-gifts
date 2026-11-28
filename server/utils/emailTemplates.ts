export interface WishlistItemChange {
  name: string;
  /** 'removed' is also used for the old name of a renamed item */
  status: 'unchanged' | 'added' | 'removed';
}

export interface WishlistUpdate {
  memberName: string;
  /** The full current wishlist, plus removed items */
  items: WishlistItemChange[];
}

export interface ChatChannelDigest {
  memberName: string;
  messageCount: number;
  /** Most recent messages, oldest first */
  latestMessages: { authorName: string; content: string; }[];
}

export interface NotificationEmailData {
  locale: string;
  recipientName: string;
  groupName: string;
  groupUrl: string;
  /** Where the recipient answers questions */
  wishlistUrl: string;
  unsubscribeUrl: string;
  wishlistUpdates: WishlistUpdate[];
  chatChannels: ChatChannelDigest[];
  /** Anonymous questions to the recipient, oldest first */
  questions: string[];
}

const translations = {
  en: {
    greeting: (name: string) => `Hi ${name},`,
    wishlistUpdated: (name: string) => `${name} updated their wishlist`,
    subjectChat: (count: number, group: string) => count === 1 ? `1 new message in ${group}` : `${count} new messages in ${group}`,
    subjectMixed: (group: string) => `News in ${group}`,
    chatTitle: (name: string, count: number) => `${count === 1 ? '1 new message' : `${count} new messages`} · Gift for ${name}`,
    moreMessages: (count: number) => count === 1 ? '+ 1 earlier message' : `+ ${count} earlier messages`,
    questionsTitle: (count: number) => count === 1
      ? 'Someone asked you a question about your wishes'
      : `Someone asked you ${count} questions about your wishes`,
    questionsInfo: 'Questions are anonymous, nobody can see who asked. Your answers are visible to everyone else in the group.',
    answerQuestions: 'Answer now',
    openGroup: 'Open Group Gifts',
    footer: (group: string) => `You receive this email because you enabled email notifications for the group "${group}".`,
    unsubscribe: 'Unsubscribe',
  },
  de: {
    greeting: (name: string) => `Hallo ${name},`,
    wishlistUpdated: (name: string) => `${name} hat die Wunschliste aktualisiert`,
    subjectChat: (count: number, group: string) => count === 1 ? `1 neue Nachricht in ${group}` : `${count} neue Nachrichten in ${group}`,
    subjectMixed: (group: string) => `Neuigkeiten in ${group}`,
    chatTitle: (name: string, count: number) => `${count === 1 ? '1 neue Nachricht' : `${count} neue Nachrichten`} · Geschenk für ${name}`,
    moreMessages: (count: number) => count === 1 ? '+ 1 frühere Nachricht' : `+ ${count} frühere Nachrichten`,
    questionsTitle: (count: number) => count === 1
      ? 'Jemand hat dir eine Frage zu deinen Wünschen gestellt'
      : `Jemand hat dir ${count} Fragen zu deinen Wünschen gestellt`,
    questionsInfo: 'Fragen sind anonym, niemand kann sehen, wer gefragt hat. Alle anderen in der Gruppe sehen deine Antworten.',
    answerQuestions: 'Jetzt antworten',
    openGroup: 'Group Gifts öffnen',
    footer: (group: string) => `Du erhältst diese E-Mail, weil du E-Mail-Benachrichtigungen für die Gruppe „${group}“ aktiviert hast.`,
    unsubscribe: 'Abmelden',
  },
};

type Translation = typeof translations.en;

const getTranslation = (locale: string): Translation =>
  locale in translations ? translations[locale as keyof typeof translations] : translations.en;

const escapeHtml = (value: string): string => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const colors = {
  background: '#f4f1ec',
  card: '#ffffff',
  primary: '#8c0327',
  text: '#2b2b2b',
  muted: '#6b6b6b',
  border: '#e8e2d9',
  added: '#1f7a3a',
  removed: '#555555',
  quoteBackground: '#faf8f5',
};

const fontStack = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;

const button = (href: string, label: string): string => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;">
  <tr>
    <td bgcolor="${colors.primary}" style="border-radius:8px;">
      <a href="${escapeHtml(href)}" target="_blank" style="display:inline-block; padding:12px 22px; font-family:${fontStack}; font-size:15px; font-weight:600; color:#ffffff; text-decoration:none; border-radius:8px;">${escapeHtml(label)}</a>
    </td>
  </tr>
</table>`;

const sectionTitle = (title: string): string =>
  `<p style="margin:0 0 8px; font-size:16px; font-weight:700; color:${colors.text};">${escapeHtml(title)}</p>`;

const wishlistItemStyle: Record<WishlistItemChange['status'], string> = {
  unchanged: `color:${colors.text};`,
  added: `color:${colors.added}; text-decoration:underline;`,
  removed: `color:${colors.removed}; text-decoration:line-through;`,
};

const wishlistUpdateHtml = (t: Translation, update: WishlistUpdate): string => {
  const items = update.items.map(item => `
  <li style="margin:0 0 4px; font-size:15px; line-height:1.45; color:${colors.text};"><span style="${wishlistItemStyle[item.status]}">${escapeHtml(item.name)}</span></li>`).join('');

  return `
<div style="padding:16px 0 0; margin-top:16px; border-top:1px solid ${colors.border};">
  ${sectionTitle(t.wishlistUpdated(update.memberName))}
  <ul style="margin:0; padding:0 0 0 20px;">${items}
  </ul>
</div>`;
};

const chatChannelHtml = (t: Translation, channel: ChatChannelDigest): string => {
  const hiddenCount = channel.messageCount - channel.latestMessages.length;
  const messages = channel.latestMessages.map(m => `
<p style="margin:0 0 6px; font-size:15px; line-height:1.45; color:${colors.text};"><b>${escapeHtml(m.authorName)}:</b> ${escapeHtml(m.content)}</p>`).join('');

  return `
<div style="padding:16px 0 0; margin-top:16px; border-top:1px solid ${colors.border};">
  ${sectionTitle(t.chatTitle(channel.memberName, channel.messageCount))}
  <div style="padding:10px 14px; background:${colors.quoteBackground}; border-left:3px solid ${colors.primary}; border-radius:4px;">
    ${hiddenCount > 0 ? `<p style="margin:0 0 6px; font-size:13px; color:${colors.muted};">${escapeHtml(t.moreMessages(hiddenCount))}</p>` : ''}
    ${messages}
  </div>
</div>`;
};

const questionsHtml = (t: Translation, questions: string[]): string => {
  const items = questions.map(q => `
    <p style="margin:0 0 6px; font-size:15px; line-height:1.45; color:${colors.text};">${escapeHtml(q)}</p>`).join('');

  return `
<div style="padding:16px 0 0; margin-top:16px; border-top:1px solid ${colors.border};">
  ${sectionTitle(t.questionsTitle(questions.length))}
  <div style="padding:10px 14px; background:${colors.quoteBackground}; border-left:3px solid ${colors.primary}; border-radius:4px;">${items}
  </div>
  <p style="margin:8px 0 0; font-size:13px; line-height:1.45; color:${colors.muted};">${escapeHtml(t.questionsInfo)}</p>
</div>`;
};

const getSubject = (t: Translation, data: NotificationEmailData): string => {
  if (data.questions.length > 0 && data.chatChannels.length === 0 && data.wishlistUpdates.length === 0) {
    return t.questionsTitle(data.questions.length);
  }
  if (data.questions.length > 0) {
    return t.subjectMixed(data.groupName);
  }
  if (data.chatChannels.length === 0 && data.wishlistUpdates.length === 1) {
    return t.wishlistUpdated(data.wishlistUpdates[0].memberName);
  }
  if (data.wishlistUpdates.length === 0) {
    const count = data.chatChannels.reduce((sum, c) => sum + c.messageCount, 0);
    return t.subjectChat(count, data.groupName);
  }
  return t.subjectMixed(data.groupName);
};

const renderHtml = (t: Translation, data: NotificationEmailData, subject: string): string => {
  const wishlistSection = data.wishlistUpdates.map(u => wishlistUpdateHtml(t, u)).join('');
  const chatSection = data.chatChannels.map(c => chatChannelHtml(t, c)).join('');
  const questionsSection = data.questions.length > 0 ? questionsHtml(t, data.questions) : '';

  return `<!DOCTYPE html>
<html lang="${escapeHtml(data.locale)}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0; padding:0; background:${colors.background}; -webkit-text-size-adjust:100%;">
  <div style="display:none; max-height:0; overflow:hidden; opacity:0;">${escapeHtml(subject)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.background}" style="background:${colors.background};">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
          <tr>
            <td style="padding:0 8px 14px; font-family:${fontStack}; font-size:18px; font-weight:800; color:${colors.primary};">
              &#127873; Group Gifts
            </td>
          </tr>
          <tr>
            <td bgcolor="${colors.card}" style="background:${colors.card}; border-radius:12px; padding:24px; font-family:${fontStack}; color:${colors.text};">
              <p style="margin:0 0 4px; font-size:13px; font-weight:600; text-transform:uppercase; letter-spacing:0.05em; color:${colors.muted};">${escapeHtml(data.groupName)}</p>
              <p style="margin:0; font-size:20px; font-weight:700; color:${colors.text};">${escapeHtml(t.greeting(data.recipientName))}</p>
              ${questionsSection}
              ${wishlistSection}
              ${chatSection}
              ${data.questions.length > 0 && data.wishlistUpdates.length === 0 && data.chatChannels.length === 0
                ? button(data.wishlistUrl, t.answerQuestions)
                : button(data.groupUrl, t.openGroup)}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 8px; font-family:${fontStack}; font-size:12px; line-height:1.5; color:${colors.muted};">
              ${escapeHtml(t.footer(data.groupName))}
              <a href="${escapeHtml(data.unsubscribeUrl)}" target="_blank" style="color:${colors.muted}; text-decoration:underline;">${escapeHtml(t.unsubscribe)}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

const renderText = (t: Translation, data: NotificationEmailData): string => {
  const lines: string[] = [t.greeting(data.recipientName), ''];

  if (data.questions.length > 0) {
    lines.push(t.questionsTitle(data.questions.length));
    data.questions.forEach(q => lines.push(`  ${q}`));
    lines.push(t.questionsInfo, `${t.answerQuestions}: ${data.wishlistUrl}`, '');
  }

  const textMarker: Record<WishlistItemChange['status'], string> = { unchanged: ' ', added: '+', removed: '-' };
  for (const update of data.wishlistUpdates) {
    lines.push(t.wishlistUpdated(update.memberName));
    update.items.forEach(item => lines.push(`  ${textMarker[item.status]} ${item.name}`));
    lines.push('');
  }

  for (const channel of data.chatChannels) {
    lines.push(t.chatTitle(channel.memberName, channel.messageCount));
    const hiddenCount = channel.messageCount - channel.latestMessages.length;
    if (hiddenCount > 0) {
      lines.push(`  ${t.moreMessages(hiddenCount)}`);
    }
    channel.latestMessages.forEach(m => lines.push(`  ${m.authorName}: ${m.content}`));
    lines.push('');
  }

  lines.push(`${t.openGroup}: ${data.groupUrl}`, '', '--', t.footer(data.groupName), `${t.unsubscribe}: ${data.unsubscribeUrl}`);
  return lines.join('\n');
};

export const renderNotificationEmail = (data: NotificationEmailData): { subject: string; html: string; text: string; } => {
  const t = getTranslation(data.locale);
  const subject = getSubject(t, data);
  return {
    subject,
    html: renderHtml(t, data, subject),
    text: renderText(t, data),
  };
};
