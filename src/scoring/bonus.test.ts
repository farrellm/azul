import { expect, test } from 'vitest';
import { completeRows, scoreBonus } from './bonus';
import { wallFrom } from './testWall';
import { buildWall, emptyWall, standardColour } from './wall';

test('an empty wall has no bonuses', () => {
  expect(scoreBonus(emptyWall())).toEqual({ rows: [], columns: [], colours: [], points: 0 });
});

test('a complete horizontal line is worth 2', () => {
  const wall = wallFrom('####.', '#####', '.....', '.....', '.....');
  expect(completeRows(wall)).toEqual([1]);
  expect(scoreBonus(wall)).toEqual({ rows: [1], columns: [], colours: [], points: 2 });
});

test('a complete vertical line is worth 7', () => {
  const wall = wallFrom('..##.', '..##.', '..##.', '..##.', '..#..');
  expect(completeRows(wall)).toEqual([]);
  expect(scoreBonus(wall)).toEqual({ rows: [], columns: [2], colours: [], points: 7 });
});

test('a complete colour is worth 10', () => {
  const wall = wallFrom('.#...', '..#..', '...#.', '....#', '#....');
  expect(scoreBonus(wall)).toEqual({ rows: [], columns: [], colours: ['yellow'], points: 10 });
});

test('a full wall earns every bonus', () => {
  expect(scoreBonus(buildWall(standardColour)).points).toBe(5 * 2 + 5 * 7 + 5 * 10);
});
