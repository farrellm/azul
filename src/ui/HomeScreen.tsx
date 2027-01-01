import { useEffect, useState } from 'react';
import type { Game } from '../game/game';
import { nextBoard } from '../game/nextBoard';
import { scoreGame } from '../game/scoreGame';
import { deleteGame, listGames, type SavedGame } from '../game/storage';
import { errorMessage } from './errorMessage';
import { routeHash } from './route';

export function HomeScreen() {
  const [games, setGames] = useState<SavedGame[]>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    listGames().then(setGames, (reason: unknown) => setError(errorMessage(reason)));
  }, []);

  async function remove(id: string, description: string) {
    if (!window.confirm(`Delete ${description}? This can’t be undone.`)) return;
    try {
      await deleteGame(id);
      setGames((current) => current?.filter((game) => game.id !== id));
      setError(undefined);
    } catch (reason) {
      setError(errorMessage(reason));
    }
  }

  return (
    <main>
      <h1>Azul Scorer</h1>
      <a className="button primary" href={routeHash({ screen: 'new' })}>
        New game
      </a>
      {error !== undefined && <p role="alert">{error}</p>}
      {games && games.length > 0 && (
        <>
          <h2>Saved games</h2>
          <ul className="games">
            {games.map((saved) => (
              <li key={saved.id} className="card">
                {saved.game ? (
                  <GameLink game={saved.game} />
                ) : (
                  <p>
                    <strong>This game can’t be opened</strong>
                    <br />
                    {saved.error.message}
                  </p>
                )}
                <button
                  type="button"
                  aria-label={`Delete ${describe(saved)}`}
                  onClick={() => void remove(saved.id, describe(saved))}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {games?.length === 0 && <p>No saved games yet.</p>}
    </main>
  );
}

function GameLink({ game }: { game: Game }) {
  const next = nextBoard(game);
  const finished = scoreGame(game).standings ? 'Finished' : 'Needs correcting';
  const status = next ? `Round ${next.round + 1}` : finished;
  const date = new Date(game.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' });
  return (
    <a href={routeHash({ screen: 'game', id: game.id })}>
      <strong>{playerNames(game)}</strong>
      <br />
      {status} · {date}
    </a>
  );
}

function playerNames(game: Game): string {
  return game.players.map(({ name }) => name).join(', ');
}

function describe({ game }: SavedGame): string {
  return game ? `the game with ${playerNames(game)}` : 'the game that can’t be opened';
}
