import type { Game } from '../game/game';
import type { GameRound } from '../game/scoreGame';
import { formatPoints } from './formatPoints';
import { openRoute } from './route';

/** Every confirmed board, each of which can be opened to correct it. */
export function RoundHistory({ game, rounds }: { game: Game; rounds: GameRound[] }) {
  return (
    <>
      <h2>Rounds</h2>
      <p>Tap a score to correct that board. The running total is underneath.</p>
      <table className="history">
        <thead>
          <tr>
            <th scope="col">
              <span aria-hidden="true">#</span>
              <span className="visually-hidden">Round</span>
            </th>
            {game.players.map(({ id, name }) => (
              <th key={id} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rounds.map(({ players, afterEnd }, round) => (
            <tr key={round}>
              <th scope="row">{round + 1}</th>
              {game.players.map(({ id, name }) => {
                const entry = players[id];
                if (!entry) return <td key={id}>–</td>;
                const flagged = afterEnd || entry.problems.length > 0;
                const change = formatPoints(entry.score.change);
                return (
                  <td key={id}>
                    <button
                      type="button"
                      className={flagged ? 'flagged' : undefined}
                      aria-label={`Correct round ${round + 1} for ${name}: ${change}, total ${entry.total}${flagged ? ', needs checking' : ''}`}
                      onClick={() =>
                        openRoute({ screen: 'correction', id: game.id, round, playerId: id })
                      }
                    >
                      {change}
                      {flagged && ' !'}
                      <br />
                      <small>{entry.total}</small>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
