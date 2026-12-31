import { expect, test } from 'vitest';
import { wallFrom } from '../scoring/testWall';
import { emptyWall } from '../scoring/wall';
import { SCHEMA_VERSION, type Game, type Observation } from './game';
import { nextBoard } from './nextBoard';

const ann = { id: 'a', name: 'Ann' };
const bo = { id: 'b', name: 'Bo' };
const empty: Observation = { wall: emptyWall(), floorCount: 0, source: 'manual' };
const fullRow: Observation = {
  ...empty,
  wall: wallFrom('#####', '.....', '.....', '.....', '.....'),
};

function gameWith(rounds: Game['rounds']): Game {
  return {
    id: 'game',
    schemaVersion: SCHEMA_VERSION,
    createdAt: '2026-01-01T12:00:00.000Z',
    wallType: 'standard',
    players: [ann, bo],
    rounds,
  };
}

test('starts with the first player', () => {
  expect(nextBoard(gameWith([]))).toEqual({ round: 0, player: ann });
});

test('moves to the next player, then to the next round', () => {
  expect(nextBoard(gameWith([{ a: empty }]))).toEqual({ round: 0, player: bo });
  expect(nextBoard(gameWith([{ a: empty, b: empty }]))).toEqual({ round: 1, player: ann });
});

test('returns to a gap in an earlier round', () => {
  expect(nextBoard(gameWith([{ a: empty }, { a: empty, b: empty }]))).toEqual({
    round: 0,
    player: bo,
  });
});

test('finishes the round in which a line is completed, then ends', () => {
  expect(nextBoard(gameWith([{ a: fullRow }]))).toEqual({ round: 0, player: bo });
  expect(nextBoard(gameWith([{ a: fullRow, b: empty }]))).toBeNull();
});

test('expects nothing for a partial round after the end', () => {
  expect(nextBoard(gameWith([{ a: fullRow, b: empty }, { a: fullRow }]))).toBeNull();
});
