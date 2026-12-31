import { useState } from 'react';
import { boardBefore, confirmBoard } from '../game/board';
import type { Game, Observation } from '../game/game';
import { nextBoard, type NextBoard } from '../game/nextBoard';
import { saveGame } from '../game/storage';
import { BoardEntry } from './BoardEntry';
import { errorMessage } from './errorMessage';
import { closeRoute, routeHash, type Route } from './route';
import { useGame } from './useGame';

/** Enters the next board of a game by hand. */
export function BoardScreen({ id }: { id: string }) {
  const { game, error } = useGame(id);
  const next = game && nextBoard(game);
  const scoreboard: Route = { screen: 'game', id };

  return (
    <main>
      <a
        href={routeHash(scoreboard)}
        onClick={(event) => {
          event.preventDefault();
          closeRoute(scoreboard);
        }}
      >
        ‹ Scoreboard
      </a>
      {error !== undefined && <p role="alert">{error}</p>}
      {next === null && <p>This game is over, so there are no more boards to enter.</p>}
      {game && next && (
        <NextBoardEntry game={game} next={next} onSaved={() => closeRoute(scoreboard)} />
      )}
    </main>
  );
}

interface NextBoardEntryProps {
  game: Game;
  next: NextBoard;
  onSaved: () => void;
}

function NextBoardEntry({ game, next: { round, player }, onSaved }: NextBoardEntryProps) {
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const previous = boardBefore(game, round, player.id);

  async function confirm(observation: Observation) {
    setSaving(true);
    setError(undefined);
    try {
      await saveGame(confirmBoard(game, round, player.id, observation));
      onSaved();
    } catch (reason) {
      setError(errorMessage(reason));
      setSaving(false);
    }
  }

  return (
    <>
      <h1 className="player">{player.name}</h1>
      <p className="subtitle">Round {round + 1}</p>
      <BoardEntry
        previous={previous}
        initial={{ wall: previous.wall, floorCount: 0, source: 'manual' }}
        saving={saving}
        onConfirm={(observation) => void confirm(observation)}
      />
      {error !== undefined && <p role="alert">{error}</p>}
    </>
  );
}
