import { onGroupUpdate } from "~/server/api/chat/connect";
import type { PutAnswer } from "~/utils/types";

/** Answers a question someone asked me */
export default defineEventHandler(async (event) => {
  const { group, member } = await getGroupData(event);
  const questionId = getRouterParams(event).questionId;

  const question = await MongoQuestions.findOne({
    _id: questionId,
    groupId: group._id.toHexString(),
    memberId: member.id,
  }).exec();
  if (!question) {
    throw createError({ statusCode: 404, statusMessage: 'Question not found' });
  }

  const body = await readBody<PutAnswer>(event);
  const answer = body.answer?.trim() || null;
  const answerChanged = answer !== question.answer;
  question.answer = answer;
  await question.save();

  onGroupUpdate(group);
  if (answer && answerChanged) {
    sendAnswerEmail(group, question);
  }

  return toClientGroup(group, member.id);
})
