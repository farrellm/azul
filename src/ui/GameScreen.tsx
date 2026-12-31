import { useEffect, useState } from 'react';
import type { Game } from '../game/game';
import { loadGame } from '../game/storage';
import { errorMessage } from './errorMessage';
import { routeHash } from './route';
import { Scoreboard } from './Scoreboard';

export function GameScreen({ id }: { id: string }) {
  const [game, setGame] = useState<Game>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    loadGame(id).then(
      (loaded) => (loaded ? setGame(loaded) : setError('This game is no longer saved.')),
      (reason: unknown) => setError(errorMessage(reason)),
    );
  }, [id]);

  return (
    <main>
      <a href={routeHash({ screen: 'home' })}>‹ All games</a>
      {error !== undefined && <p role="alert">{error}</p>}
      {game && <Scoreboard game={game} />}
    </main>
  );
}
