import { defineMongooseModel } from "#nuxt/mongoose";
import { Schema, Types } from "mongoose";

export interface DbUserInGroup {
    token: string;
    groupId: Types.ObjectId;
    memberId: string;
    /** When this user first saw the group, null until they open the app after being added */
    viewedDate: Date | null;
}

export const MongoUserGroups = defineMongooseModel<DbUserInGroup>({
    name: 'auth',
    schema: {
        token: {
            type: Schema.Types.String,
            required: true,
        },
        groupId: {
            type: Schema.Types.ObjectId,
            required: true,
        },
        memberId: {
            type: Schema.Types.String,
            required: true,
        },
        viewedDate: {
            type: Schema.Types.Date,
            default: null,
        },
    },
    options: {

    },
    hooks(schema) {

    },
})