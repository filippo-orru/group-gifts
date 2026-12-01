import { defineMongooseModel } from '#nuxt/mongoose'
import { Schema, Types } from 'mongoose';
import type { Group, GroupBudgetForMe, GroupMember, OtherMemberWishlistItem } from '~/utils/types';
import type { Exclusion, Pairing } from '~/utils/assignment';

interface WishlistItem {
    id: string;
    name: string;
    bought: boolean;
}

interface GiftItem {
    id: string;
    name: string;
    date: Date;
    buyerId: string;
    price: number;
}

interface BudgetForMember {
    userId: string;
    amount: number;
    flexible: boolean;
}

export interface DbEmailNotifications {
    address: string;
    locale: string;
    /** Secret used in the unsubscribe link */
    unsubscribeToken: string;
    /** Chat messages up to this date have been covered by a digest (or predate the subscription) */
    chatNotifiedUntil: Date;
    lastChatDigestAt: Date | null;
}

/** Tracks wishlist edits that the responsible member has not been notified about yet */
export interface DbPendingWishlistChange {
    /** Wishlist as it was before the first unnotified edit */
    previousItems: { id: string; name: string; }[];
    lastEditAt: Date;
}

export interface DbGroupMember {
    id: string;
    name: string;
    /** id of other member who is responsible for this member */
    responsibleMemberId: string;
    wishlist: WishlistItem[];
    budget: BudgetForMember[];
    gifts: GiftItem[];
    emailNotifications: DbEmailNotifications | null;
    pendingWishlistChange: DbPendingWishlistChange | null;
}

export interface DbGroup {
    name: string;
    inviteId: string;
    maxBudget: number | null;
    secretMode: boolean;
    fixedBudget: number | null;
    date: Date;
    createdDate: Date;
    members: DbGroupMember[];
    transactions: DbTransaction[];
    exclusions: Exclusion[];
    /** Pairings of the group this one continues. Avoided when drawing, if possible. Never sent to clients. */
    previousPairings: Pairing[];
    /** The group that continues this one, e.g. next year's group */
    nextGroupId: string | null;
}

export interface DbTransaction {
    id: string;
    completed: boolean;
}

const transactionSchema = new Schema<DbTransaction>({
    id: {
        type: 'string',
        required: true,
    },
    completed: {
        type: 'boolean',
        required: true,
    },
}, { _id: false });

const wishlistSchema = new Schema<WishlistItem>({
    id: {
        type: 'string',
        required: true,
    },
    name: {
        type: 'string',
        required: true,
    },

    bought: {
        type: 'boolean',
        required: true,
    },
}, { _id: false });

const giftSchema = new Schema<GiftItem>({
    id: {
        type: 'string',
        required: true,
    },
    name: {
        type: 'string',
        required: true,
    },
    date: {
        type: 'date',
        required: true,
    },
    buyerId: {
        type: 'string',
        required: true,
    },
    price: {
        type: 'number',
        required: true,
    },
}, { _id: false });

const pairingSchema = new Schema<Pairing>({
    giverId: {
        type: 'string',
        required: true,
    },
    receiverId: {
        type: 'string',
        required: true,
    },
}, { _id: false });

const budgetForMemberSchema = new Schema({
    userId: {
        type: 'string',
        required: true,
    },
    amount: {
        type: 'number',
        required: true,
    },
    flexible: {
        type: 'boolean',
        required: false,
        default: false,
    }
}, { _id: false });

const emailNotificationsSchema = new Schema<DbEmailNotifications>({
    address: {
        type: 'string',
        required: true,
    },
    locale: {
        type: 'string',
        required: true,
    },
    unsubscribeToken: {
        type: 'string',
        required: true,
    },
    chatNotifiedUntil: {
        type: 'date',
        required: true,
    },
    lastChatDigestAt: {
        type: 'date',
        required: false,
        default: null,
    },
}, { _id: false });

const pendingWishlistChangeSchema = new Schema<DbPendingWishlistChange>({
    previousItems: [new Schema({
        id: {
            type: 'string',
            required: true,
        },
        name: {
            type: 'string',
            required: true,
        },
    }, { _id: false })],
    lastEditAt: {
        type: 'date',
        required: true,
    },
}, { _id: false });

const groupMemberSchema = new Schema<DbGroupMember>({
    id: {
        type: 'string',
        required: true,
    },
    name: {
        type: 'string',
        required: true,
    },
    responsibleMemberId: {
        type: 'string',
        required: true,
    },
    wishlist: [wishlistSchema],
    budget: [budgetForMemberSchema],
    gifts: [giftSchema],
    emailNotifications: {
        type: emailNotificationsSchema,
        required: false,
        default: null,
    },
    pendingWishlistChange: {
        type: pendingWishlistChangeSchema,
        required: false,
        default: null,
    },
}, { _id: false });


export const MongoGroups = defineMongooseModel<DbGroup>({
    name: 'groups',
    schema: {
        name: {
            type: 'string',
            required: true,
        },
        inviteId: {
            type: 'string',
            required: true,
        },
        maxBudget: {
            type: 'number',
            required: false,
            default: null,
        },
        secretMode: {
            type: 'boolean',
            required: true,
            default: false,
        },
        fixedBudget: {
            type: 'number',
            required: false,
            default: null,
        },
        date: {
            type: 'date',
            required: true,
        },
        createdDate: {
            type: 'date',
            required: true,
        },
        members: [groupMemberSchema],
        transactions: {
            type: [transactionSchema],
            default: [],
        },
        exclusions: {
            type: [[String]],
            default: [],
        },
        previousPairings: {
            type: [pairingSchema],
            default: [],
        },
        nextGroupId: {
            type: 'string',
            required: false,
            default: null,
        },
    },
    options: {

    },
    hooks(schema) {

    },
})


export const toClientGroup = async (group: DbGroup & { _id: Types.ObjectId }, memberIdMe: string): Promise<Group> => {
    const usersForGroup: DbUserInGroup[] = await MongoUserGroups.find({ groupId: group._id }).exec();
    const chatMessages: ChatMessage[] = (await MongoMessages.find({ groupId: group._id }).exec()).map(m => toClientMessage(m));
    const questions = await MongoQuestions.find({ groupId: group._id.toHexString() }).sort({ date: 1 }).exec();
    const questionsFor = (memberId: string) => questions.filter((q) => q.memberId === memberId);

    const me = group.members.find((m) => m.id === memberIdMe);
    if (!me) {
        console.error("Member not found in group. This should not happen", memberIdMe, group.members);
        throw new Error("Member not found in group");
    }

    const groupMemberMe = {
        id: me.id,
        name: me.name,
        email: me.emailNotifications?.address ?? null,
        wishlist: me.wishlist.map((item) => ({
            id: item.id,
            name: item.name,
        })),
        questions: questionsFor(me.id).map((q) => ({
            id: q._id.toHexString(),
            question: q.question,
            answer: q.answer,
            date: q.date.getTime(),
        })),
    };
    const clientGroup: Group = {
        id: group._id.toHexString(),
        inviteId: group.inviteId,
        name: group.name,
        fixedBudget: group.fixedBudget || null,
        maxBudget: group.maxBudget,
        secretMode: group.secretMode,
        date: group.date.getTime(),
        exclusions: group.exclusions ?? [],
        nextGroupId: group.nextGroupId ?? null,
        me: groupMemberMe,
        members: group.members
            .filter((member) => member.id !== memberIdMe)
            .map((member): GroupMember => {
                // If noone has a flexible budget for this member, the responsible member is the default
                const memberIdsWithFlexibleBudget = member.budget
                    .filter(b => b.flexible)
                    .map(m => m.userId);
                if (memberIdsWithFlexibleBudget.length === 0) {
                    memberIdsWithFlexibleBudget.push(member.responsibleMemberId);
                }

                const myBudget = member.budget.find((b) => b.userId === memberIdMe);

                return {
                    id: member.id,
                    name: member.name,
                    wishlist: member.wishlist.map((item): OtherMemberWishlistItem => ({
                        id: item.id,
                        name: item.name,
                        bought: item.bought,
                    })),
                    joined: usersForGroup.some((u) => u.memberId === member.id && u.viewedDate !== null),
                    hasEmailNotifications: member.emailNotifications !== null,
                    myBudget: myBudget ? {
                        amount: myBudget.amount,
                        flexible: myBudget.flexible,
                    } : null,
                    memberIdsWithFlexibleBudget,
                    otherBudgetSum: member.budget
                        .filter((m) => m.userId !== memberIdMe)
                        .reduce((acc, b) => acc + b.amount, 0),
                    responsibleMemberId: member.responsibleMemberId,
                    gifts: member.gifts.map((gift) => ({
                        id: gift.id,
                        name: gift.name,
                        date: gift.date.getTime(),
                        buyerId: gift.buyerId,
                        price: gift.price,
                    })),
                    questions: questionsFor(member.id).map((q) => ({
                        id: q._id.toHexString(),
                        question: q.question,
                        answer: q.answer,
                        date: q.date.getTime(),
                    })),
                };
            }),
    };

    return clientGroup;
};
