import { useEffect, useState } from 'react';
import type { Game } from '../game/game';
import { loadGame } from '../game/storage';
import { errorMessage } from './errorMessage';

/** Loads a saved game. Both results are `undefined` until it has finished. */
export function useGame(id: string): { game?: Game; error?: string } {
  const [result, setResult] = useState<{ game?: Game; error?: string }>({});

  useEffect(() => {
    loadGame(id).then(
      (game) => setResult(game ? { game } : { error: 'This game is no longer saved.' }),
      (reason: unknown) => setResult({ error: errorMessage(reason) }),
    );
  }, [id]);

  return result;
}
