import { IDBFactory } from 'fake-indexeddb';
import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { wallFrom } from '../scoring/testWall';
import { SCHEMA_VERSION, type Game } from './game';
import {
  deleteGame,
  listGames,
  loadGame,
  requestPersistentStorage,
  saveGame,
  UnsupportedVersionError,
} from './storage';

function gameWith(changes: Partial<Game> = {}): Game {
  return {
    id: 'game',
    schemaVersion: SCHEMA_VERSION,
    createdAt: '2026-01-01T12:00:00.000Z',
    wallType: 'standard',
    players: [
      { id: 'a', name: 'Ann' },
      { id: 'b', name: 'Bo' },
    ],
    rounds: [
      {
        a: {
          wall: wallFrom('#....', '.#...', '.....', '.....', '.....'),
          floorCount: 2,
          source: 'manual',
        },
      },
    ],
    ...changes,
  };
}

/** Writes and reads records directly, as another version of the app would. */
async function putRaw(game: Game): Promise<void> {
  const db = await openDB('azul-scorer');
  await db.put('games', game);
  db.close();
}

async function getRaw(id: string): Promise<unknown> {
  const db = await openDB('azul-scorer');
  const game: unknown = await db.get('games', id);
  db.close();
  return game;
}

beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('saved games', () => {
  test('load exactly as saved', async () => {
    await saveGame(gameWith());
    expect(await loadGame('game')).toEqual(gameWith());
  });

  test('survive a restart of the app', async () => {
    await saveGame(gameWith());
    vi.resetModules();
    const restarted = await import('./storage');
    expect(await restarted.loadGame('game')).toEqual(gameWith());
  });

  test('are replaced when saved again', async () => {
    await saveGame(gameWith());
    await saveGame(gameWith({ rounds: [] }));
    expect(await listGames()).toEqual([{ id: 'game', game: gameWith({ rounds: [] }) }]);
  });

  test('keep the last of several overlapping saves', async () => {
    const versions = [1, 2, 3].map((count) =>
      gameWith({ rounds: Array.from({ length: count }, () => ({})) }),
    );
    await Promise.all(versions.map(saveGame));
    expect(await loadGame('game')).toEqual(versions[2]);
  });

  test('are listed newest first', async () => {
    await saveGame(gameWith({ id: 'a', createdAt: '2026-01-02T00:00:00.000Z' }));
    await saveGame(gameWith({ id: 'b', createdAt: '2026-01-03T00:00:00.000Z' }));
    await saveGame(gameWith({ id: 'c', createdAt: '2026-01-01T00:00:00.000Z' }));
    expect((await listGames()).map(({ id }) => id)).toEqual(['b', 'a', 'c']);
  });

  test('can be deleted without affecting others', async () => {
    await saveGame(gameWith({ id: 'a' }));
    await saveGame(gameWith({ id: 'b' }));
    await deleteGame('a');
    expect(await loadGame('a')).toBeUndefined();
    expect((await listGames()).map(({ id }) => id)).toEqual(['b']);
  });

  test('start out empty', async () => {
    expect(await listGames()).toEqual([]);
    expect(await loadGame('game')).toBeUndefined();
    await expect(deleteGame('game')).resolves.toBeUndefined();
  });
});

describe('a game with an unknown schema version', () => {
  const unknown = gameWith({ id: 'unknown', schemaVersion: SCHEMA_VERSION + 1 });

  beforeEach(async () => {
    await saveGame(gameWith());
    await putRaw(unknown);
  });

  test('gives a clear error and is kept', async () => {
    await expect(loadGame('unknown')).rejects.toThrow(UnsupportedVersionError);
    await expect(loadGame('unknown')).rejects.toThrow('Nothing has been lost');
    expect(await getRaw('unknown')).toEqual(unknown);
  });

  test('is listed with its error, after the games that can be opened', async () => {
    expect(await listGames()).toEqual([
      { id: 'game', game: gameWith() },
      { id: 'unknown', error: expect.any(UnsupportedVersionError) as unknown },
    ]);
  });

  test('cannot be overwritten', async () => {
    await expect(saveGame(gameWith({ id: 'unknown' }))).rejects.toThrow(UnsupportedVersionError);
    expect(await getRaw('unknown')).toEqual(unknown);
  });

  test('cannot be saved', async () => {
    await expect(saveGame({ ...unknown, id: 'new' })).rejects.toThrow(UnsupportedVersionError);
    expect(await getRaw('new')).toBeUndefined();
  });

  test('can be deleted', async () => {
    await deleteGame('unknown');
    expect(await getRaw('unknown')).toBeUndefined();
  });
});

test('a database from a newer app gives a clear error and is kept', async () => {
  await saveGame(gameWith());
  (await openDB('azul-scorer', 99)).close();
  await expect(listGames()).rejects.toThrow(UnsupportedVersionError);
  await expect(saveGame(gameWith({ rounds: [] }))).rejects.toThrow(UnsupportedVersionError);
  expect(await getRaw('game')).toEqual(gameWith());
});

describe('persistent storage', () => {
  test.each([true, false])('reports the browser’s answer: %s', async (answer) => {
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.resolve(answer) } });
    expect(await requestPersistentStorage()).toBe(answer);
  });

  test('is not granted when the browser lacks support', async () => {
    vi.stubGlobal('navigator', {});
    expect(await requestPersistentStorage()).toBe(false);
  });
});
