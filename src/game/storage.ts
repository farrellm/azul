import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { SCHEMA_VERSION, type Game } from './game';

const DATABASE_NAME = 'azul-scorer';

/**
 * Version of the database layout: its stores and indexes. The format of the
 * games inside is versioned separately, by `SCHEMA_VERSION`.
 */
const DATABASE_VERSION = 1;

interface Database extends DBSchema {
  games: { key: string; value: Game };
}

/** Saved data has a version this app doesn't know. The data is left untouched. */
export class UnsupportedVersionError extends Error {
  override name = 'UnsupportedVersionError';

  constructor(options?: ErrorOptions) {
    super(
      'This was saved by a different version of the app. Nothing has been lost: update the app to open it.',
      options,
    );
  }
}

/** A listed game, or the reason it can't be opened. */
export type SavedGame =
  | { id: string; game: Game; error?: undefined }
  | { id: string; game?: undefined; error: UnsupportedVersionError };

/**
 * Adds a game, or replaces the one with the same id. Refuses to replace a game
 * whose version is unknown, since that would lose data.
 */
export async function saveGame(game: Game): Promise<void> {
  assertSupported(game);
  await withDatabase(async (db) => {
    const transaction = db.transaction('games', 'readwrite');
    const existing = await transaction.store.get(game.id);
    if (existing) assertSupported(existing);
    // A write can still fail after `put` succeeds, for example if storage is full.
    await Promise.all([transaction.store.put(game), transaction.done]);
  });
}

/** Resolves to `undefined` if there is no such game. */
export async function loadGame(id: string): Promise<Game | undefined> {
  const game = await withDatabase((db) => db.get('games', id));
  if (game) assertSupported(game);
  return game;
}

/** Every saved game, newest first, then any that can't be opened. */
export async function listGames(): Promise<SavedGame[]> {
  const games = await withDatabase((db) => db.getAll('games'));
  const readable = games
    .filter(isSupported)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const unreadable = games.filter((game) => !isSupported(game));
  return [
    ...readable.map((game) => ({ id: game.id, game })),
    ...unreadable.map(({ id }) => ({ id, error: new UnsupportedVersionError() })),
  ];
}

/** Deletes a game of any version. Does nothing if there is no such game. */
export async function deleteGame(id: string): Promise<void> {
  await withDatabase((db) => db.delete('games', id));
}

/**
 * Asks the browser not to clear saved games when space runs low. Resolves to
 * whether it agreed; games are still saved if it didn't.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return await navigator.storage.persist();
  } catch {
    // Not supported, or not allowed in this context.
    return false;
  }
}

function isSupported(game: Game): boolean {
  return game.schemaVersion === SCHEMA_VERSION;
}

function assertSupported(game: Game): void {
  if (!isSupported(game)) throw new UnsupportedVersionError();
}

/**
 * Opens the database for a single operation. Phones can drop a connection while
 * the app is in the background, so none is kept open.
 */
async function withDatabase<T>(
  operation: (db: IDBPDatabase<Database>) => Promise<T>,
): Promise<T> {
  const db = await openDB<Database>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(database) {
      database.createObjectStore('games', { keyPath: 'id' });
    },
  }).catch((error: unknown) => {
    // The database was created by a newer version of the app.
    if (error instanceof DOMException && error.name === 'VersionError') {
      throw new UnsupportedVersionError({ cause: error });
    }
    throw error;
  });
  try {
    return await operation(db);
  } finally {
    db.close();
  }
}
