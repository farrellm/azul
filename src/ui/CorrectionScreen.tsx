import { ConfirmBoard } from './ConfirmBoard';
import { ScoreboardLink } from './ScoreboardLink';
import { useGame } from './useGame';

interface CorrectionScreenProps {
  id: string;
  /** Index of the round. */
  round: number;
  playerId: string;
}

/** Corrects a board that was already confirmed. */
export function CorrectionScreen({ id, round, playerId }: CorrectionScreenProps) {
  const { game, error } = useGame(id);
  const player = game?.players.find((other) => other.id === playerId);
  const confirmed = game?.rounds[round]?.[playerId];

  return (
    <main>
      <ScoreboardLink id={id} />
      {error !== undefined && <p role="alert">{error}</p>}
      {game && !(player && confirmed) && <p>This board hasn’t been entered yet.</p>}
      {game && player && confirmed && (
        <ConfirmBoard
          game={game}
          round={round}
          player={player}
          initial={confirmed}
          hint="Correct the board as it was at the end of this round. Later rounds keep their own tiles, so check those too."
        />
      )}
    </main>
  );
}
