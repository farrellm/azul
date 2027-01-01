import { useState } from 'react';
import { removeRoundsAfter } from '../game/board';
import type { Game } from '../game/game';
import { saveGame } from '../game/storage';
import { errorMessage } from './errorMessage';
import { routeHash } from './route';
import { Scoreboard } from './Scoreboard';
import { useGame } from './useGame';

export function GameScreen({ id }: { id: string }) {
  const { game: loaded, error: loadError } = useGame(id);
  const [changed, setChanged] = useState<Game>();
  const [saveError, setSaveError] = useState<string>();
  const game = changed ?? loaded;
  const error = loadError ?? saveError;

  async function endAt(current: Game, round: number) {
    const question = `Delete everything after round ${round + 1}? This can’t be undone.`;
    if (!window.confirm(question)) return;
    try {
      const shortened = removeRoundsAfter(current, round);
      await saveGame(shortened);
      setChanged(shortened);
      setSaveError(undefined);
    } catch (reason) {
      setSaveError(errorMessage(reason));
    }
  }

  return (
    <main>
      <a href={routeHash({ screen: 'home' })}>‹ All games</a>
      {error !== undefined && <p role="alert">{error}</p>}
      {game && <Scoreboard game={game} onEndAt={(round) => void endAt(game, round)} />}
    </main>
  );
}
