import { expect, test } from 'vitest';
import { wallFrom } from '../scoring/testWall';
import { emptyWall, type Wall } from '../scoring/wall';
import { boardBefore, confirmBoard, removeRoundsAfter } from './board';
import { createGame } from './createGame';
import type { Observation } from './game';

const first = wallFrom('#....', '.....', '.....', '.....', '.....');
const second = wallFrom('##...', '.....', '.....', '.....', '.....');

const observe = (wall: Wall, floorCount = 0): Observation => ({
  wall,
  floorCount,
  source: 'manual',
});

function setUp() {
  const game = createGame(['Ann', 'Bo']);
  return { game, ann: game.players[0]!.id, bo: game.players[1]!.id };
}

test('a board starts empty with no points', () => {
  const { game, ann } = setUp();
  expect(boardBefore(game, 0, ann)).toEqual({ wall: emptyWall(), total: 0 });
});

test('a board before a round reflects only that player’s earlier rounds', () => {
  const { game, ann, bo } = setUp();
  let played = confirmBoard(game, 0, ann, observe(first));
  played = confirmBoard(played, 0, bo, observe(emptyWall(), 2));
  played = confirmBoard(played, 1, ann, observe(second));

  expect(boardBefore(played, 0, ann)).toEqual({ wall: emptyWall(), total: 0 });
  expect(boardBefore(played, 1, ann)).toEqual({ wall: first, total: 1 });
  expect(boardBefore(played, 2, ann)).toEqual({ wall: second, total: 3 });
  expect(boardBefore(played, 1, bo)).toEqual({ wall: emptyWall(), total: 0 });
});

test('confirming keeps other boards and leaves the original game alone', () => {
  const { game, ann, bo } = setUp();
  const one = confirmBoard(game, 0, ann, observe(first));
  const two = confirmBoard(one, 0, bo, observe(second));
  expect(game.rounds).toEqual([]);
  expect(one.rounds).toEqual([{ [ann]: observe(first) }]);
  expect(two.rounds).toEqual([{ [ann]: observe(first), [bo]: observe(second) }]);
});

test('confirming again replaces the earlier reading', () => {
  const { game, ann } = setUp();
  const once = confirmBoard(game, 0, ann, observe(first));
  expect(confirmBoard(once, 0, ann, observe(second)).rounds).toEqual([{ [ann]: observe(second) }]);
});

test('a round can’t be skipped', () => {
  const { game, ann } = setUp();
  expect(() => confirmBoard(game, 1, ann, observe(first))).toThrow(RangeError);
});

test('removing later rounds keeps the given one and leaves the original game alone', () => {
  const { game, ann } = setUp();
  let played = confirmBoard(game, 0, ann, observe(first));
  played = confirmBoard(played, 1, ann, observe(second));
  expect(removeRoundsAfter(played, 0).rounds).toEqual([{ [ann]: observe(first) }]);
  expect(removeRoundsAfter(played, 1)).toEqual(played);
  expect(played.rounds).toHaveLength(2);
});
