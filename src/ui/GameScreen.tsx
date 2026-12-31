import { routeHash } from './route';
import { Scoreboard } from './Scoreboard';
import { useGame } from './useGame';

export function GameScreen({ id }: { id: string }) {
  const { game, error } = useGame(id);

  return (
    <main>
      <a href={routeHash({ screen: 'home' })}>‹ All games</a>
      {error !== undefined && <p role="alert">{error}</p>}
      {game && <Scoreboard game={game} />}
    </main>
  );
}
