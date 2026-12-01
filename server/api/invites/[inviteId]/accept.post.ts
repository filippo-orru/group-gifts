import type { DbUserInGroup } from "~/server/models/userGroups.schema";
import type { AcceptInviteBody } from "~/utils/types";

export default defineEventHandler(async (event) => {
  const inviteId = getRouterParams(event).inviteId;
  const body: AcceptInviteBody = await readBody(event);
  const token = getToken(event);

  const group = await MongoGroups.findOne({
    inviteId: inviteId
  }).exec();
  if (!group) {
    throw new Error("Invite not found");
  }
  const member = group.members.find((m) => m.id === body.memberId);
  if (!member) {
    throw new Error("Member id not found in group");
  }
  setEmailNotifications(member, body.email, body.locale);
  await group.save();

  const userGroup = await MongoUserGroups.findOne({
    token: token,
    groupId: group._id,
  }).exec();
  if (userGroup) {
    await userGroup.deleteOne(); // Allow changing member
  }

  const userGroupAssociation: DbUserInGroup = {
    token: token,
    groupId: group._id,
    memberId: body.memberId,
    viewedDate: new Date(),
  };

  await MongoUserGroups.create(userGroupAssociation);
})
