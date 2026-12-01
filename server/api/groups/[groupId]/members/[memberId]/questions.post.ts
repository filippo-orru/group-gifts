import { randomBytes } from "crypto";
import { onGroupUpdate } from "~/server/api/chat/connect";
import type { DbQuestion } from "~/server/models/questions.schema";
import type { PostQuestion } from "~/utils/types";

/** Anonymously asks a member a question about their wishes */
export default defineEventHandler(async (event) => {
  const { group, member } = await getGroupData(event);
  const targetMemberId = getRouterParams(event).memberId;
  if (targetMemberId === member.id || !group.members.some((m) => m.id === targetMemberId)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid member' });
  }

  const body = await readBody<PostQuestion>(event);
  const question = body.question?.trim();
  if (!question) {
    throw createError({ statusCode: 400, statusMessage: 'Question is empty' });
  }

  const dbQuestion: DbQuestion = {
    groupId: group._id.toHexString(),
    memberId: targetMemberId,
    askerId: member.id,
    question,
    answer: null,
    date: new Date(),
    accessToken: randomBytes(24).toString('base64url'),
  };
  await MongoQuestions.create(dbQuestion);

  onGroupUpdate(group);
  sendQuestionEmail(group, dbQuestion);

  return toClientGroup(group, member.id);
})
