import { H3Event } from 'h3';
import type { DbGroup, DbGroupMember } from '../models/groups.schema';
import type { Document, Types } from 'mongoose';
import { drawAssignment } from '~/utils/assignment';

export type GroupData =
  Promise<{ group: DbGroup & Document<Types.ObjectId>; member: DbGroupMember; }>;

export const getGroupData = async (event: H3Event): GroupData => {
  const groupId = getRouterParams(event).groupId;
  const token = getToken(event);

  return getGroupDataByTokenAndGroupId(token, groupId);
}

export const getGroupDataByTokenAndGroupId = async (token: string, groupId: string): GroupData => {
  const userGroups = await MongoUserGroups.find({ token: token }).exec();
  const userInGroup = userGroups.find((g) => g.groupId.toHexString() === groupId);
  if (!userInGroup) {
    throw new Error("User not in group");
  }

  const group = await MongoGroups.findOne({ _id: groupId }).exec();
  if (!group) {
    throw new Error("Group not found");
  }

  const member = group.members.find((m) => m.id === userInGroup.memberId);
  if (!member) {
    console.error("Member not found in group. This should not happen, I think?",
      userInGroup.memberId, group.members);
    throw new Error("Member not found in group");
  }

  return { group, member };
}
/** Randomly decides who is responsible for whom, respecting the group's exclusions */
export const drawResponsibleMembers = (group: Pick<DbGroup, 'members' | 'exclusions' | 'previousPairings'>) => {
  const result = drawAssignment(group.members.map((m) => m.id), group.exclusions, group.previousPairings);
  if (result.state === 'impossible') {
    throw createError({ statusCode: 400, statusMessage: 'Exclusions make an assignment impossible' });
  }
  for (const member of group.members) {
    member.responsibleMemberId = result.responsibleByReceiverId.get(member.id)!;
  }
}
