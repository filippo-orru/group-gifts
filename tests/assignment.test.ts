import { expect, test, describe } from 'vitest'
import { drawAssignment, isValidExclusion, type Exclusion, type Pairing } from '../utils/assignment';

/** The draw is random, so every check runs on many draws */
const runs = 200;

const expectValidAssignment = (memberIds: string[], exclusions: Exclusion[]) => {
    const result = drawAssignment(memberIds, exclusions, []);
    if (result.state !== 'ok') throw new Error('Expected an assignment');

    const responsible = result.responsibleByReceiverId;
    expect([...responsible.keys()].sort()).toEqual([...memberIds].sort());
    expect([...responsible.values()].sort()).toEqual([...memberIds].sort());
    for (const [receiverId, giverId] of responsible) {
        expect(giverId).not.toBe(receiverId);
        for (const exclusion of exclusions) {
            expect(exclusion.includes(giverId) && exclusion.includes(receiverId)).toBe(false);
        }
    }
    return responsible;
};

describe('drawAssignment', () => {
    test('assigns everyone without exclusions', () => {
        for (let i = 0; i < runs; i++) {
            expectValidAssignment(['a', 'b', 'c'], []);
        }
    });

    test('respects a couple', () => {
        for (let i = 0; i < runs; i++) {
            expectValidAssignment(['a', 'b', 'c', 'd'], [['a', 'b']]);
        }
    });

    test('keeps two families from drawing within their own family', () => {
        const familyA = ['a1', 'a2', 'a3', 'a4'];
        const familyB = ['b1', 'b2', 'b3', 'b4'];
        for (let i = 0; i < runs; i++) {
            const responsible = expectValidAssignment([...familyA, ...familyB], [familyA, familyB]);
            for (const [receiverId, giverId] of responsible) {
                expect(receiverId[0]).not.toBe(giverId[0]);
            }
        }
    });

    test('respects overlapping exclusions', () => {
        const exclusions = [['a', 'b', 'c'], ['c', 'd'], ['e', 'f']];
        for (let i = 0; i < runs; i++) {
            expectValidAssignment(['a', 'b', 'c', 'd', 'e', 'f'], exclusions);
        }
    });

    test('is impossible when a family is more than half of the group', () => {
        expect(drawAssignment(['a', 'b', 'c', 'd'], [['a', 'b', 'c']], []).state).toBe('impossible');
    });

    test('is impossible when everyone is in one family', () => {
        expect(drawAssignment(['a', 'b', 'c'], [['a', 'b', 'c']], []).state).toBe('impossible');
    });

    test('avoids previous pairings if possible', () => {
        const previousPairings: Pairing[] = [
            { giverId: 'a', receiverId: 'c' },
            { giverId: 'c', receiverId: 'b' },
            { giverId: 'b', receiverId: 'd' },
            { giverId: 'd', receiverId: 'a' },
        ];
        for (let i = 0; i < runs; i++) {
            const result = drawAssignment(['a', 'b', 'c', 'd'], [['a', 'b']], previousPairings);
            if (result.state !== 'ok') throw new Error('Expected an assignment');
            for (const { giverId, receiverId } of previousPairings) {
                expect(result.responsibleByReceiverId.get(receiverId)).not.toBe(giverId);
            }
        }
    });

    test('repeats previous pairings when exclusions leave no other way', () => {
        // a can only give to c or d, and gave to both before
        const previousPairings: Pairing[] = [{ giverId: 'a', receiverId: 'c' }, { giverId: 'b', receiverId: 'd' },
            { giverId: 'a', receiverId: 'd' }, { giverId: 'b', receiverId: 'c' }];
        expect(drawAssignment(['a', 'b', 'c', 'd'], [['a', 'b'], ['c', 'd']], previousPairings).state).toBe('ok');
    });
});

describe('isValidExclusion', () => {
    const isMember = (id: string) => ['a', 'b', 'c'].includes(id);

    test('accepts two or more distinct members', () => {
        expect(isValidExclusion(['a', 'b'], isMember)).toBe(true);
        expect(isValidExclusion(['a', 'b', 'c'], isMember)).toBe(true);
    });

    test('rejects fewer than two members', () => {
        expect(isValidExclusion([], isMember)).toBe(false);
        expect(isValidExclusion(['a'], isMember)).toBe(false);
    });

    test('rejects duplicate members', () => {
        expect(isValidExclusion(['a', 'a'], isMember)).toBe(false);
    });

    test('rejects unknown members', () => {
        expect(isValidExclusion(['a', 'x'], isMember)).toBe(false);
    });

    test('rejects anything that is not a list', () => {
        expect(isValidExclusion('ab', isMember)).toBe(false);
        expect(isValidExclusion(null, isMember)).toBe(false);
        expect(isValidExclusion({ length: 2 }, isMember)).toBe(false);
    });
});
