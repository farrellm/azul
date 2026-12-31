import type { Game } from '../game/game';
import { nextBoard } from '../game/nextBoard';
import { scoreGame } from '../game/scoreGame';
import { formatPoints } from './formatPoints';
import { openRoute } from './route';

export function Scoreboard({ game }: { game: Game }) {
  const { rounds, totals } = scoreGame(game);
  const next = nextBoard(game);
  const current = next && rounds[next.round];

  return (
    <>
      <h1>{next ? `Round ${next.round + 1}` : 'Game over'}</h1>
      {next && (
        <div className="card next">
          Next board: <strong>{next.player.name}</strong>
          <button
            type="button"
            className="primary"
            onClick={() => openRoute({ screen: 'board', id: game.id })}
          >
            Enter board
          </button>
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th scope="col">Player</th>
            {next && <th scope="col">This round</th>}
            <th scope="col">{next ? 'Total' : 'Total before bonuses'}</th>
          </tr>
        </thead>
        <tbody>
          {game.players.map(({ id, name }) => (
            <tr key={id} aria-current={next?.player.id === id || undefined}>
              <th scope="row">{name}</th>
              {next && <td>{formatChange(current?.players[id]?.score.change)}</td>}
              <td>{totals[id]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/** A dash stands for a board not yet confirmed. */
function formatChange(change: number | undefined): string {
  return change === undefined ? '–' : formatPoints(change);
}
