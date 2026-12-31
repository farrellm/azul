import { describe, expect, test } from 'vitest';
import { wallFrom } from '../scoring/testWall';
import type { Game, Observation } from './game';
import { scoreGame } from './scoreGame';

type Rows = Parameters<typeof wallFrom>;

function seen(floorCount: number, ...rows: Rows): Observation {
  return { wall: wallFrom(...rows), floorCount, source: 'manual' };
}

function gameOf(playerIds: string[], rounds: Game['rounds']): Game {
  return {
    id: 'game',
    schemaVersion: 1,
    createdAt: '2026-12-31T12:00:00.000Z',
    wallType: 'standard',
    players: playerIds.map((id) => ({ id, name: id })),
    rounds,
  };
}

/** Scored by hand; the comments give each tile's points from top to bottom. */
const handScored = gameOf(
  ['ann', 'bob'],
  [
    {
      ann: seen(0, '#....', '#....', '.....', '.....', '.....'), // 1 + 2 = 3
      bob: seen(7, '#....', '.....', '.....', '.....', '.....'), // 1 - 14, stops at 0
    },
    {
      ann: seen(2, '##...', '##...', '#....', '.....', '.....'), // 2 + 4 + 3 - 2 = 7
      bob: seen(1, '#....', '.#...', '..#..', '.....', '.....'), // 1 + 1 - 1 = 1
    },
    {
      ann: seen(1, '###..', '##...', '##...', '#....', '.....'), // 3 + 5 + 4 - 1 = 11
      bob: seen(0, '##...', '.#...', '..#..', '...#.', '.....'), // 4 + 1 = 5
    },
    {
      ann: seen(3, '####.', '###..', '##...', '##...', '#....'), // 4 + 5 + 6 + 5 - 4 = 16
      bob: seen(2, '###..', '.##..', '..#..', '...#.', '....#'), // 3 + 5 + 1 - 2 = 7
    },
    {
      ann: seen(0, '#####', '###..', '###..', '##...', '##...'), // 5 + 6 + 7 = 18
      bob: seen(0, '####.', '.##..', '..#..', '..##.', '....#'), // 4 + 6 = 10
    },
  ],
);

/** The hand-scored game with one observation replaced. */
function corrected(round: number, playerId: string, observation: Observation): Game {
  return {
    ...handScored,
    rounds: handScored.rounds.map((entry, index) =>
      index === round ? { ...entry, [playerId]: observation } : entry,
    ),
  };
}

function totalsOf(game: Game, playerId: string) {
  return scoreGame(game).rounds.map((round) => round.players[playerId]?.total);
}

describe('a complete hand-scored game', () => {
  test('has the known total after every round', () => {
    expect(totalsOf(handScored, 'ann')).toEqual([3, 10, 21, 37, 55]);
    expect(totalsOf(handScored, 'bob')).toEqual([0, 1, 6, 13, 23]);
    expect(scoreGame(handScored).totals).toEqual({ ann: 55, bob: 23 });
  });

  test('ends with the known bonuses and standings', () => {
    const score = scoreGame(handScored);
    expect(score.consistent).toBe(true);
    expect(score.endRound).toBe(4);
    expect(score.standings).toEqual([
      {
        playerId: 'ann',
        rank: 1,
        roundTotal: 55,
        bonus: { rows: [0], columns: [0, 1], colours: [], points: 16 },
        total: 71,
      },
      {
        playerId: 'bob',
        rank: 2,
        roundTotal: 23,
        bonus: { rows: [], columns: [], colours: ['blue'], points: 10 },
        total: 33,
      },
    ]);
  });
});

describe('a game in progress', () => {
  test('starts at 0 with no rounds', () => {
    expect(scoreGame(gameOf(['ann', 'bob'], []))).toEqual({
      rounds: [],
      totals: { ann: 0, bob: 0 },
      endRound: null,
      consistent: true,
      standings: null,
    });
  });

  test('has no standings before a horizontal line is complete', () => {
    const score = scoreGame({ ...handScored, rounds: handScored.rounds.slice(0, 4) });
    expect(score.endRound).toBeNull();
    expect(score.standings).toBeNull();
  });

  test('does not end until every player is confirmed', () => {
    const { ann } = handScored.rounds[4]!;
    const score = scoreGame({ ...handScored, rounds: [...handScored.rounds.slice(0, 4), { ann }] });
    expect(score.rounds[4]!.complete).toBe(false);
    expect(score.totals).toEqual({ ann: 55, bob: 13 });
    expect(score.endRound).toBeNull();
    expect(score.consistent).toBe(true);
    expect(score.standings).toBeNull();
  });
});

describe('correcting an early round', () => {
  test('updates every later total', () => {
    const game = corrected(0, 'bob', seen(0, '#....', '.....', '.....', '.....', '.....'));
    expect(totalsOf(game, 'bob')).toEqual([1, 2, 7, 14, 24]);
    expect(totalsOf(game, 'ann')).toEqual(totalsOf(handScored, 'ann'));
    expect(scoreGame(game).standings?.[1]?.total).toBe(34);
  });

  test('flags a later round that is missing an added tile', () => {
    const score = scoreGame(
      corrected(0, 'ann', seen(0, '#....', '#....', '.....', '.....', '....#')),
    );
    expect(score.rounds.map((round) => round.players.ann!.problems)).toEqual([
      [],
      [{ type: 'missing-tile', spaces: [{ row: 4, col: 4 }] }],
      [],
      [],
      [],
    ]);
    expect(score.consistent).toBe(false);
    expect(score.standings).toBeNull();
  });

  test('flags a later round that gains a removed tile as well as its own', () => {
    const score = scoreGame(
      corrected(0, 'ann', seen(0, '#....', '.....', '.....', '.....', '.....')),
    );
    expect(score.rounds[1]!.players.ann!.problems.map(({ type }) => type)).toEqual([
      'multiple-new-tiles-in-row',
    ]);
    expect(score.consistent).toBe(false);
  });

  test('flags rounds after one that now ends the game', () => {
    const full = seen(0, '#####', '###..', '##...', '##...', '#....');
    const score = scoreGame(corrected(3, 'ann', full));
    expect(score.endRound).toBe(3);
    expect(score.rounds.map((round) => round.afterEnd)).toEqual([false, false, false, false, true]);
    expect(score.consistent).toBe(false);
    expect(score.standings).toBeNull();
  });

  test('an unconfirmed player in an earlier round makes the game inconsistent', () => {
    const [first, ...rest] = handScored.rounds;
    const score = scoreGame({ ...handScored, rounds: [{ ann: first!.ann }, ...rest] });
    expect(score.rounds[0]!.complete).toBe(false);
    expect(score.consistent).toBe(false);
    expect(score.standings).toBeNull();
  });
});

describe('tie-breaks', () => {
  // Every player builds one or two rows from the left, one tile a round. A lone
  // row scores 1 + 2 + 3 + 4 + 5 = 15; the floor count is set in the last round.
  function oneRound(columns: number, ...filledRows: number[]): Rows {
    return Array.from({ length: 5 }, (_, row) =>
      filledRows.includes(row) ? '#'.repeat(columns).padEnd(5, '.') : '.....',
    ) as Rows;
  }

  function play(builds: Record<string, { rows: number[]; lastFloor: number }>): Game {
    return gameOf(
      Object.keys(builds),
      [1, 2, 3, 4, 5].map((columns) =>
        Object.fromEntries(
          Object.entries(builds).map(([id, { rows, lastFloor }]) => [
            id,
            seen(columns === 5 ? lastFloor : 0, ...oneRound(columns, ...rows)),
          ]),
        ),
      ),
    );
  }

  function ranks(game: Game) {
    return scoreGame(game).standings?.map(({ playerId, total, rank }) => [playerId, total, rank]);
  }

  test('the player with more complete horizontal lines wins a tie', () => {
    // Two separate rows: 30 + 4 = 34, less 14 = 20 for bob.
    // Cat: one row, 15 + 2 = 17. Ann must reach 20 with a single row.
    const game = play({
      ann: { rows: [0], lastFloor: 0 },
      bob: { rows: [0, 2], lastFloor: 7 },
      cat: { rows: [0], lastFloor: 0 },
    });
    // Three isolated tiles in other rows bring ann from 17 to 20.
    const last = game.rounds[4]!;
    const rounds = [
      ...game.rounds.slice(0, 4),
      { ...last, ann: seen(0, '#####', '.....', '#....', '..#..', '....#') },
    ];
    expect(ranks({ ...game, rounds })).toEqual([
      ['bob', 20, 1],
      ['ann', 20, 2],
      ['cat', 17, 3],
    ]);
  });

  test('players still tied share the victory, and the next rank is skipped', () => {
    const game = play({
      ann: { rows: [0], lastFloor: 1 },
      bob: { rows: [0], lastFloor: 0 },
      cat: { rows: [4], lastFloor: 0 },
    });
    expect(ranks(game)).toEqual([
      ['bob', 17, 1],
      ['cat', 17, 1],
      ['ann', 16, 3],
    ]);
  });
});
