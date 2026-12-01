import type { DbUserInGroup } from "~/server/models/userGroups.schema";

/**
 * Redeems the link of a question email: this device gets access to the group as the member the question was asked to.
 * Called by the client instead of following the link directly, because the device cookie is `SameSite=Strict`
 * and therefore missing when the link is opened from an email client.
 */
export default defineEventHandler(async (event): Promise<{ groupId: string; }> => {
  const accessToken = getRouterParams(event).token;
  const question = accessToken ? await MongoQuestions.findOne({ accessToken }).exec() : null;
  const group = question ? await MongoGroups.findById(question.groupId).exec() : null;
  if (!question || !group || !group.members.some((m) => m.id === question.memberId)) {
    throw createError({ statusCode: 404, statusMessage: 'Link not found' });
  }

  const token = getToken(event);
  const userGroup = await MongoUserGroups.findOne({ token, groupId: group._id }).exec();
  if (userGroup?.memberId !== question.memberId) {
    await userGroup?.deleteOne();
    const userGroupAssociation: DbUserInGroup = {
      token,
      groupId: group._id,
      memberId: question.memberId,
      viewedDate: new Date(),
    };
    await MongoUserGroups.create(userGroupAssociation);
  }

  return { groupId: group._id.toHexString() };
})
