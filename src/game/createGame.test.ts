import { expect, test } from 'vitest';
import { checkNames, cleanNames, createGame } from './createGame';

test('trims names and drops blank ones, keeping the order', () => {
  expect(cleanNames([' Ann ', '', 'Bo', '  '])).toEqual(['Ann', 'Bo']);
});

test('accepts 2 to 4 different names', () => {
  expect(checkNames(['Ann'])).toMatch(/at least 2/);
  expect(checkNames(['Ann', 'Bo'])).toBeNull();
  expect(checkNames(['Ann', 'Bo', 'Cy', 'Di'])).toBeNull();
  expect(checkNames(['Ann', 'Bo', 'Cy', 'Di', 'Ed'])).toMatch(/at most 4/);
  expect(checkNames(['Ann', 'ann'])).toMatch(/different/);
});

test('creates an empty standard game with distinct player ids', () => {
  const game = createGame(['Ann', 'Bo']);
  expect(game).toMatchObject({ wallType: 'standard', rounds: [] });
  expect(game.players.map(({ name }) => name)).toEqual(['Ann', 'Bo']);
  expect(new Set(game.players.map(({ id }) => id)).size).toBe(2);
});

test('refuses invalid names', () => {
  expect(() => createGame(['Ann'])).toThrow(/at least 2/);
});
