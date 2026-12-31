import { useState, type SubmitEvent } from 'react';
import { checkNames, cleanNames, createGame, MAX_PLAYERS, MIN_PLAYERS } from '../game/createGame';
import { requestPersistentStorage, saveGame } from '../game/storage';
import { errorMessage } from './errorMessage';
import { replaceRoute, routeHash } from './route';

export function NewGameScreen() {
  const [names, setNames] = useState<string[]>(() => Array<string>(MAX_PLAYERS).fill(''));
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function start(event: SubmitEvent) {
    event.preventDefault();
    const players = cleanNames(names);
    const problem = checkNames(players);
    if (problem !== null) {
      setError(problem);
      return;
    }
    setSaving(true);
    try {
      const game = createGame(players);
      await saveGame(game);
      // Some browsers ask the player, so don't wait for the answer.
      void requestPersistentStorage();
      replaceRoute({ screen: 'game', id: game.id });
    } catch (reason) {
      setError(errorMessage(reason));
      setSaving(false);
    }
  }

  return (
    <main>
      <a href={routeHash({ screen: 'home' })}>‹ All games</a>
      <h1>New game</h1>
      <p>Enter the players in the order you’ll score their boards.</p>
      <form onSubmit={(event) => void start(event)}>
        {names.map((name, index) => (
          <label key={index}>
            Player {index + 1}
            {index >= MIN_PLAYERS && ' (optional)'}
            <input
              value={name}
              maxLength={30}
              autoComplete="off"
              autoCapitalize="words"
              onChange={(event) => setNames(names.with(index, event.target.value))}
            />
          </label>
        ))}
        {error !== undefined && <p role="alert">{error}</p>}
        <button type="submit" className="primary" disabled={saving}>
          Start game
        </button>
      </form>
    </main>
  );
}
