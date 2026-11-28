import { getGroupData } from "~/server/utils/groups";
import type { MemberWishlistItem, PutMyWishlist } from "~/utils/types";

export default defineEventHandler(async (event) => {
    const { group, member } = await getGroupData(event);

    const body: PutMyWishlist = await readBody(event);
    const items = body.items.filter(i => i.name);

    // Keep the snapshot from before the first unnotified edit, so the email shows all changes since then
    member.pendingWishlistChange = {
        previousItems: member.pendingWishlistChange?.previousItems
            ?? member.wishlist.map(item => ({ id: item.id, name: item.name })),
        lastEditAt: new Date(),
    };

    member.wishlist = items.map(item => {
        const existingItem = member.wishlist.find(w => w.id === item.id);

        return {
            id: item.id,
            name: item.name,
            bought: existingItem ? existingItem.bought : false,
        };
    });

    await group.save();

    return toClientGroup(group, member.id);
})
