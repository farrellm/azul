import { boardBefore } from '../game/board';
import { nextBoard } from '../game/nextBoard';
import { ConfirmBoard } from './ConfirmBoard';
import { ScoreboardLink } from './ScoreboardLink';
import { useGame } from './useGame';

/** Enters the next board of a game by hand. */
export function BoardScreen({ id }: { id: string }) {
  const { game, error } = useGame(id);
  const next = game && nextBoard(game);

  return (
    <main>
      <ScoreboardLink id={id} />
      {error !== undefined && <p role="alert">{error}</p>}
      {next === null && <p>This game is over, so there are no more boards to enter.</p>}
      {game && next && (
        <ConfirmBoard
          game={game}
          round={next.round}
          player={next.player}
          initial={{
            wall: boardBefore(game, next.round, next.player.id).wall,
            floorCount: 0,
            source: 'manual',
          }}
          hint="Tap the spaces that gained a tile this round."
        />
      )}
    </main>
  );
}
