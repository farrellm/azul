import { expect, test } from 'vitest';
import { parseHash, routeHash, type Route } from './route';

test.each<Route>([
  { screen: 'home' },
  { screen: 'new' },
  { screen: 'game', id: 'a1-b2' },
  { screen: 'board', id: 'a1-b2' },
  { screen: 'correction', id: 'a1-b2', round: 0, playerId: 'c3-d4' },
])(
  'reads back the hash for $screen',
  (route) => {
    expect(parseHash(routeHash(route))).toEqual(route);
  },
);

test.each(['', '#', '#/game/', '#/game/a1/other', '#/unknown', '#/game/a1/round/0/b2'])('leads home from %j', (hash) => {
  expect(parseHash(hash)).toEqual({ screen: 'home' });
});
