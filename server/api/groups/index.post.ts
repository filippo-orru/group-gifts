import { readBody } from 'h3';
import { onGroupUpdate } from '~/server/api/chat/connect';
import type { DbGroup, DbGroupMember } from '~/server/models/groups.schema';
import type { DbUserInGroup } from '~/server/models/userGroups.schema';
import { isValidExclusion, type Exclusion, type Pairing } from '~/utils/assignment';
import { generateId } from '~/utils/utils';
import type { CreateGroup } from '~/utils/types';



export default defineEventHandler(async (event) => {
  const token = getToken(event);

  const body: CreateGroup = await readBody(event);

  if (!body.name || !body.members || !body.date || body.members.length < 2 ||
    body.members.some((member) => !member.name) ||
    !Array.isArray(body.exclusions) ||
    body.exclusions.some((exclusion) =>
      !isValidExclusion(exclusion, (index: number) => Number.isInteger(index) && !!body.members[index]))) {
    // TODO use library like zod
    throw createError({ statusCode: 400, statusMessage: 'Invalid request' });
  }

  const previousGroup = body.previousGroupId
    ? (await getGroupDataByTokenAndGroupId(token, body.previousGroupId)).group
    : null;

  const keptIds = new Set<string>();
  const members = body.members.map((member): DbGroupMember => {
    // Keeping the id of a previous member lets us avoid their previous pairings and auto-join them
    const keepId = !!member.previousId && !keptIds.has(member.previousId) &&
      (previousGroup?.members.some((m) => m.id === member.previousId) ?? false);
    if (keepId) keptIds.add(member.previousId!);
    return {
      id: keepId ? member.previousId! : generateId(),
      name: member.name,
      wishlist: [],
      gifts: [],
      budget: [],
      responsibleMemberId: '',
      emailNotifications: null,
      pendingWishlistChange: null,
    };
  });
  // The creator is the first member
  setEmailNotifications(members[0], body.email, body.locale);
  for (const member of members.slice(1)) {
    const previousEmail = previousGroup?.members.find((m) => m.id === member.id)?.emailNotifications;
    if (previousEmail) {
      setEmailNotifications(member, previousEmail.address, previousEmail.locale);
    }
  }

  const exclusions = body.exclusions.map((exclusion): Exclusion => exclusion.map((index) => members[index].id));
  const previousPairings = (previousGroup?.members ?? []).map((m): Pairing => ({
    giverId: m.responsibleMemberId,
    receiverId: m.id,
  }));

  const group: DbGroup = {
    name: body.name!,
    inviteId: generateId(),
    members: members,
    maxBudget: body.maxBudget,
    secretMode: body.secretMode,
    fixedBudget: body.fixedBudget,
    date: new Date(body.date),
    createdDate: new Date(),
    transactions: [],
    exclusions,
    previousPairings,
    nextGroupId: null,
  };
  drawResponsibleMembers(group);

  const dbGroup = await MongoGroups.create(group);

  const now = new Date();
  const userGroupAssociations: DbUserInGroup[] = [];
  if (previousGroup) {
    // Previous members get access right away, but only count as joined once they have seen the new group
    const previousUsers = await MongoUserGroups.find({ groupId: previousGroup._id }).exec();
    userGroupAssociations.push(...previousUsers
      .filter((u) => members.some((m) => m.id === u.memberId))
      .map((u): DbUserInGroup => ({
        token: u.token,
        groupId: dbGroup._id,
        memberId: u.memberId,
        viewedDate: u.token === token ? now : null,
      })));

    previousGroup.nextGroupId = dbGroup._id.toHexString();
    await previousGroup.save();
  }
  if (!userGroupAssociations.some((u) => u.token === token)) {
    userGroupAssociations.push({ token, groupId: dbGroup._id, memberId: members[0].id, viewedDate: now });
  }

  await MongoUserGroups.insertMany(userGroupAssociations);
  if (previousGroup) {
    onGroupUpdate(previousGroup);
  }

  const myMemberId = userGroupAssociations.find((u) => u.token === token)!.memberId;
  return toClientGroup(dbGroup, myMemberId);
})
