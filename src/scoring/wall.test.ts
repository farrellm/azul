import { expect, test } from 'vitest';
import { buildWall, emptyWall, hasTile, standardColour } from './wall';

test('the standard wall has the printed colour pattern', () => {
  expect(buildWall(standardColour)).toEqual([
    ['blue', 'yellow', 'red', 'black', 'white'],
    ['white', 'blue', 'yellow', 'red', 'black'],
    ['black', 'white', 'blue', 'yellow', 'red'],
    ['red', 'black', 'white', 'blue', 'yellow'],
    ['yellow', 'red', 'black', 'white', 'blue'],
  ]);
});

test('an empty wall is 5×5 with no tiles', () => {
  const wall = emptyWall();
  expect(wall.map((row) => row.length)).toEqual([5, 5, 5, 5, 5]);
  expect(wall.flat().every((space) => space === null)).toBe(true);
});

test('spaces outside the wall hold no tile', () => {
  const full = buildWall(standardColour);
  expect(hasTile(full, { row: 4, col: 4 })).toBe(true);
  expect(hasTile(full, { row: -1, col: 0 })).toBe(false);
  expect(hasTile(full, { row: 0, col: 5 })).toBe(false);
});
