import { useState } from 'react';
import { boardBefore, confirmBoard } from '../game/board';
import type { Game, Observation, Player } from '../game/game';
import { saveGame } from '../game/storage';
import { BoardEntry } from './BoardEntry';
import { errorMessage } from './errorMessage';
import { closeRoute } from './route';

interface ConfirmBoardProps {
  game: Game;
  /** Index of the round. */
  round: number;
  player: Player;
  initial: Observation;
  hint: string;
}

/** Saves one player's board for a round once confirmed, then shows the scoreboard. */
export function ConfirmBoard({ game, round, player, initial, hint }: ConfirmBoardProps) {
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function confirm(observation: Observation) {
    setSaving(true);
    setError(undefined);
    try {
      await saveGame(confirmBoard(game, round, player.id, observation));
      closeRoute({ screen: 'game', id: game.id });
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
        previous={boardBefore(game, round, player.id)}
        initial={initial}
        hint={hint}
        saving={saving}
        onConfirm={(observation) => void confirm(observation)}
      />
      {error !== undefined && <p role="alert">{error}</p>}
    </>
  );
}
