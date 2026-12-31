import { expect, test } from 'vitest';
import { parseHash, routeHash, type Route } from './route';

test.each<Route>([
  { screen: 'home' },
  { screen: 'new' },
  { screen: 'game', id: 'a1-b2' },
  { screen: 'board', id: 'a1-b2' },
])(
  'reads back the hash for $screen',
  (route) => {
    expect(parseHash(routeHash(route))).toEqual(route);
  },
);

test.each(['', '#', '#/game/', '#/game/a1/other', '#/unknown'])('leads home from %j', (hash) => {
  expect(parseHash(hash)).toEqual({ screen: 'home' });
});
