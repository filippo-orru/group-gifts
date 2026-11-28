import { getGroupData } from "~/server/utils/groups";
import type { PutMyEmail } from "~/utils/types";

export default defineEventHandler(async (event) => {
    const { group, member } = await getGroupData(event);
    const body: PutMyEmail = await readBody(event);

    if (body.email?.trim()) {
        setEmailNotifications(member, body.email, body.locale);
    } else {
        member.emailNotifications = null;
    }

    await group.save();

    return toClientGroup(group, member.id);
})
