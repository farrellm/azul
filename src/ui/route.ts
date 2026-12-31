import { useSyncExternalStore } from 'react';

export type Route = { screen: 'home' } | { screen: 'new' } | { screen: 'game'; id: string };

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
  }
}

/** Anything unknown leads home. */
export function parseHash(hash: string): Route {
  if (hash === '#/new') return { screen: 'new' };
  const id = /^#\/game\/([\w-]+)$/.exec(hash)?.[1];
  return id === undefined ? { screen: 'home' } : { screen: 'game', id };
}

export function useRoute(): Route {
  return parseHash(useSyncExternalStore(subscribe, () => window.location.hash));
}

/** Changes screen without leaving the current one in the back button's history. */
export function replaceRoute(route: Route): void {
  window.location.replace(routeHash(route));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}
