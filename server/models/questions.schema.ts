import { defineMongooseModel } from '#nuxt/mongoose';

/** An anonymous question to a member about their wishes */
export interface DbQuestion {
    groupId: string;
    /** The member the question is for */
    memberId: string;
    /** Never revealed to anyone */
    askerId: string;
    question: string;
    answer: string | null;
    date: Date;
}

export const MongoQuestions = defineMongooseModel<DbQuestion>({
    name: 'questions',
    schema: {
        groupId: {
            type: 'string',
            required: true,
        },
        memberId: {
            type: 'string',
            required: true,
        },
        askerId: {
            type: 'string',
            required: true,
        },
        question: {
            type: 'string',
            required: true,
        },
        answer: {
            type: 'string',
            required: false,
            default: null,
        },
        date: {
            type: 'date',
            required: true,
        },
    },
});
