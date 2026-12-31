import type { Game } from '../game/game';
import { nextBoard } from '../game/nextBoard';
import { scoreGame } from '../game/scoreGame';

export function Scoreboard({ game }: { game: Game }) {
  const { rounds, totals } = scoreGame(game);
  const next = nextBoard(game);
  const current = next && rounds[next.round];

  return (
    <>
      <h1>{next ? `Round ${next.round + 1}` : 'Game over'}</h1>
      {next && (
        <p className="card">
          Next board: <strong>{next.player.name}</strong>
          <br />
          <small>Entering boards isn’t available yet.</small>
        </p>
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

/** Points gained or lost in a round, or a dash for a board not yet confirmed. */
function formatChange(change: number | undefined): string {
  if (change === undefined) return '–';
  return change < 0 ? `−${-change}` : `+${change}`;
}
