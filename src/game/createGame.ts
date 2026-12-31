import { SCHEMA_VERSION, type Game } from './game';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

/** Trims the names as typed and drops the blank ones. */
export function cleanNames(names: readonly string[]): string[] {
  return names.map((name) => name.trim()).filter((name) => name !== '');
}

/** Why a game can't start with these cleaned names, or `null` if it can. */
export function checkNames(names: readonly string[]): string | null {
  if (names.length < MIN_PLAYERS) return `Enter at least ${MIN_PLAYERS} names.`;
  if (names.length > MAX_PLAYERS) return `Enter at most ${MAX_PLAYERS} names.`;
  if (new Set(names.map((name) => name.toLowerCase())).size < names.length) {
    return 'Give each player a different name.';
  }
  return null;
}

/** A new game with no rounds, for names that pass `checkNames`. */
export function createGame(names: readonly string[]): Game {
  const problem = checkNames(names);
  if (problem !== null) throw new Error(problem);
  return {
    id: crypto.randomUUID(),
    schemaVersion: SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    wallType: 'standard',
    players: names.map((name) => ({ id: crypto.randomUUID(), name })),
    rounds: [],
  };
}
