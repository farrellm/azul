import { useSyncExternalStore } from 'react';

export type Route =
  | { screen: 'home' }
  | { screen: 'new' }
  | { screen: 'game'; id: string }
  /** Entry of the game's next board. */
  | { screen: 'board'; id: string }
  /** Correction of a board already confirmed. `round` is an index. */
  | { screen: 'correction'; id: string; round: number; playerId: string };

/**
 * Screens are kept in the URL's hash, so the phone's back button and reloading
 * work, and GitHub Pages only ever has to serve one page.
 */
export function routeHash(route: Route): string {
  switch (route.screen) {
    case 'home':
      return '#/';
    case 'new':
      return '#/new';
    case 'game':
      return `#/game/${route.id}`;
    case 'board':
      return `#/game/${route.id}/board`;
    case 'correction':
      // Rounds are numbered from 1 wherever the player can see them.
      return `#/game/${route.id}/round/${route.round + 1}/${route.playerId}`;
  }
}

/** Anything unknown leads home. */
export function parseHash(hash: string): Route {
  if (hash === '#/new') return { screen: 'new' };
  const [, gameId, round, playerId] =
    /^#\/game\/([\w-]+)\/round\/([1-9]\d*)\/([\w-]+)$/.exec(hash) ?? [];
  if (gameId !== undefined && playerId !== undefined) {
    return { screen: 'correction', id: gameId, round: Number(round) - 1, playerId };
  }
  const [, id, board] = /^#\/game\/([\w-]+)(\/board)?$/.exec(hash) ?? [];
  if (id === undefined) return { screen: 'home' };
  return { screen: board === undefined ? 'game' : 'board', id };
}

export function useRoute(): Route {
  return parseHash(useSyncExternalStore(subscribe, () => window.location.hash));
}

/** Changes screen without leaving the current one in the back button's history. */
export function replaceRoute(route: Route): void {
  window.location.replace(routeHash(route));
}

/** Opens a screen that `closeRoute` can later leave. */
export function openRoute(route: Route): void {
  window.location.hash = routeHash(route);
  // Kept with the history entry, so it survives a reload.
  window.history.replaceState({ opened: true }, '');
}

/**
 * Returns from a screen to its parent. Goes back if the parent opened it, so
 * that the history doesn't grow with every board; a screen reached directly by
 * its URL is replaced instead.
 */
export function closeRoute(parent: Route): void {
  const state = window.history.state as { opened?: boolean } | null;
  if (state?.opened) window.history.back();
  else replaceRoute(parent);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}
