import { onGroupUpdate } from "~/server/api/chat/connect";
import type { PutAssignment } from "~/utils/types";

/** Saves the exclusions and redraws who is responsible for whom */
export default defineEventHandler(async (event) => {
  const { group, member } = await getGroupData(event);

  const body = await readBody<PutAssignment>(event);
  const memberIds = new Set(group.members.map((m) => m.id));
  if (!Array.isArray(body.exclusions) ||
    body.exclusions.some((pair) => pair.length !== 2 || pair.some((id) => !memberIds.has(id)))) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid request' });
  }

  group.exclusions = body.exclusions;
  drawResponsibleMembers(group);
  await group.save();

  onGroupUpdate(group);

  return toClientGroup(group, member.id);
})
