/** Members who must not be assigned to each other, in any direction, e.g. a couple or a family */
export type Exclusion = string[];

/** An exclusion needs at least two distinct members, all of which must exist */
export const isValidExclusion = <T>(exclusion: unknown, isMember: (member: T) => boolean): exclusion is T[] =>
    Array.isArray(exclusion) && exclusion.length >= 2 &&
    new Set(exclusion).size === exclusion.length && exclusion.every(isMember);

/** `giverId` was responsible for `receiverId` */
export interface Pairing {
    giverId: string;
    receiverId: string;
}

export type AssignmentResult =
    | { state: 'ok'; responsibleByReceiverId: Map<string, string> }
    | { state: 'impossible' };

const shuffle = <T>(items: T[]): T[] => {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

/**
 * Finds a giver for every receiver such that every member gives to exactly one other member.
 * Uses bipartite matching (Kuhn's algorithm) on shuffled members, so the result is random,
 * and always finds an assignment if one exists.
 */
const findMatching = (memberIds: string[], isAllowed: (giverId: string, receiverId: string) => boolean):
    Map<string, string> | null => {
    const giverByReceiver = new Map<string, string>();

    const tryAssign = (giverId: string, visited: Set<string>): boolean => {
        for (const receiverId of shuffle(memberIds)) {
            if (visited.has(receiverId) || !isAllowed(giverId, receiverId)) continue;
            visited.add(receiverId);

            const currentGiver = giverByReceiver.get(receiverId);
            if (currentGiver === undefined || tryAssign(currentGiver, visited)) {
                giverByReceiver.set(receiverId, giverId);
                return true;
            }
        }
        return false;
    };

    for (const giverId of shuffle(memberIds)) {
        if (!tryAssign(giverId, new Set())) {
            return null;
        }
    }
    return giverByReceiver;
};

/**
 * Randomly decides who is responsible for whom.
 * Exclusions are always respected. Previous pairings are avoided if possible.
 */
export const drawAssignment = (
    memberIds: string[],
    exclusions: Exclusion[],
    previousPairings: Pairing[],
): AssignmentResult => {
    const isExcluded = (a: string, b: string) =>
        a === b || exclusions.some((exclusion) => exclusion.includes(a) && exclusion.includes(b));
    const wasPreviousPairing = (giverId: string, receiverId: string) =>
        previousPairings.some(p => p.giverId === giverId && p.receiverId === receiverId);

    if (previousPairings.length > 0) {
        const matching = findMatching(memberIds,
            (giver, receiver) => !isExcluded(giver, receiver) && !wasPreviousPairing(giver, receiver));
        if (matching) {
            return { state: 'ok', responsibleByReceiverId: matching };
        }
    }

    const matching = findMatching(memberIds, (giver, receiver) => !isExcluded(giver, receiver));
    if (matching) {
        return { state: 'ok', responsibleByReceiverId: matching };
    }
    return { state: 'impossible' };
};
