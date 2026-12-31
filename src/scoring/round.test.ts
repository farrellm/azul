import { describe, expect, test } from 'vitest';
import { applyRound, checkRound, compareWalls, floorPenalty, scoreRound } from './round';
import { wallFrom } from './testWall';
import { buildWall, emptyWall, standardColour } from './wall';

const empty = emptyWall();

test('compares walls in scoring order', () => {
  const previous = wallFrom('#....', '.....', '..#..', '.....', '.....');
  const current = wallFrom('....#', '.....', '..#..', '#....', '.....');
  expect(compareWalls(previous, current)).toEqual({
    added: [
      { row: 0, col: 4 },
      { row: 3, col: 0 },
    ],
    missing: [{ row: 0, col: 0 }],
  });
});

describe('tile scoring', () => {
  test("matches the design's worked example", () => {
    const previous = wallFrom('.....', '.##..', '...#.', '.....', '.....');
    const current = wallFrom('.....', '.###.', '...#.', '...#.', '.....');
    expect(scoreRound(previous, current, 3)).toEqual({
      tiles: [
        { row: 1, col: 3, horizontal: 3, vertical: 2, points: 5 },
        { row: 3, col: 3, horizontal: 1, vertical: 3, points: 3 },
      ],
      tilePoints: 8,
      floorPenalty: 4,
      change: 4,
    });
  });

  test('an isolated tile scores 1, ignoring diagonal neighbours', () => {
    const previous = wallFrom('.....', '.#.#.', '.....', '.#.#.', '.....');
    const current = wallFrom('.....', '.#.#.', '..#..', '.#.#.', '.....');
    expect(scoreRound(previous, current, 0).tilePoints).toBe(1);
  });

  test.each([
    ['horizontal', wallFrom('.....', '.....', '##...', '.....', '.....'), 3],
    ['vertical', wallFrom('..#..', '..#..', '.....', '.....', '.....'), 3],
    ['horizontal, joining two runs', wallFrom('.....', '.....', '##.##', '.....', '.....'), 5],
    ['vertical, joining two runs', wallFrom('..#..', '..#..', '.....', '..#..', '..#..'), 5],
    ['both directions', wallFrom('.....', '..#..', '.#...', '.....', '.....'), 4],
    ['both, joining two runs each', wallFrom('..#..', '..#..', '##.##', '..#..', '..#..'), 10],
    ['broken by gaps', wallFrom('..#..', '.....', '#...#', '.....', '..#..'), 1],
  ])('centre tile with a run that is %s', (_, previous, points) => {
    const current = buildWall((space) =>
      space.row === 2 && space.col === 2
        ? standardColour(space)
        : previous[space.row]![space.col]!,
    );
    expect(scoreRound(previous, current, 0).tilePoints).toBe(points);
  });

  test('a new tile does not count towards the tiles above it', () => {
    const current = wallFrom('#....', '#....', '#....', '#....', '#....');
    const { tiles } = scoreRound(empty, current, 0);
    expect(tiles.map((tile) => tile.points)).toEqual([1, 2, 3, 4, 5]);
  });

  test('a round with no new tiles scores nothing', () => {
    const wall = wallFrom('##...', '.....', '.....', '.....', '.....');
    expect(scoreRound(wall, wall, 0)).toEqual({
      tiles: [],
      tilePoints: 0,
      floorPenalty: 0,
      change: 0,
    });
  });
});

describe('floor line', () => {
  test.each([
    [0, 0],
    [1, 1],
    [2, 2],
    [3, 4],
    [4, 6],
    [5, 8],
    [6, 11],
    [7, 14],
  ])('%i occupied spaces cost %i', (count, penalty) => {
    expect(floorPenalty(count)).toBe(penalty);
  });

  test.each([-1, 8, 1.5, NaN])('rejects a count of %d', (count) => {
    expect(() => floorPenalty(count)).toThrow(RangeError);
  });
});

describe('running total', () => {
  const oneTile = wallFrom('#....', '.....', '.....', '.....', '.....');

  test('adds the change for the round', () => {
    expect(applyRound(10, scoreRound(empty, oneTile, 3))).toBe(7);
  });

  test('stops at 0', () => {
    expect(applyRound(2, scoreRound(empty, oneTile, 7))).toBe(0);
  });

  test('counts tile points before the penalty', () => {
    expect(applyRound(0, scoreRound(empty, oneTile, 1))).toBe(0);
    expect(applyRound(1, scoreRound(empty, oneTile, 2))).toBe(0);
    expect(applyRound(2, scoreRound(empty, oneTile, 2))).toBe(1);
  });
});

describe('consistency checks', () => {
  test('accepts one new tile in every row', () => {
    const previous = wallFrom('#....', '.....', '.....', '.....', '.....');
    const current = wallFrom('##...', '#....', '..#..', '....#', '.#...');
    expect(checkRound(previous, current)).toEqual([]);
  });

  test('flags every missing tile', () => {
    const previous = wallFrom('#....', '.....', '..##.', '.....', '.....');
    const current = wallFrom('.....', '.....', '..#..', '.....', '.....');
    expect(checkRound(previous, current)).toEqual([
      {
        type: 'missing-tile',
        spaces: [
          { row: 0, col: 0 },
          { row: 2, col: 3 },
        ],
      },
    ]);
  });

  test('flags each row with more than one new tile', () => {
    const current = wallFrom('#....', '.#.#.', '.....', '.....', '###..');
    expect(checkRound(empty, current)).toEqual([
      {
        type: 'multiple-new-tiles-in-row',
        row: 1,
        spaces: [
          { row: 1, col: 1 },
          { row: 1, col: 3 },
        ],
      },
      {
        type: 'multiple-new-tiles-in-row',
        row: 4,
        spaces: [
          { row: 4, col: 0 },
          { row: 4, col: 1 },
          { row: 4, col: 2 },
        ],
      },
    ]);
  });

  test('reports both problems together', () => {
    const previous = wallFrom('#....', '.....', '.....', '.....', '.....');
    const current = wallFrom('.##..', '.....', '.....', '.....', '.....');
    expect(checkRound(previous, current).map((problem) => problem.type)).toEqual([
      'missing-tile',
      'multiple-new-tiles-in-row',
    ]);
  });
});
