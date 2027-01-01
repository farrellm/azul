import type { Player } from '../game/game';
import type { Standing } from '../game/scoreGame';
import { COLOUR_BONUS, COLUMN_BONUS, ROW_BONUS } from '../scoring/bonus';
import { formatPoints } from './formatPoints';

interface StandingsProps {
  players: Player[];
  /** Best first. */
  standings: Standing[];
}

/** The final result, with how each player's bonuses were earned. */
export function Standings({ players, standings }: StandingsProps) {
  const nameOf = (id: string) => players.find((player) => player.id === id)?.name ?? '';

  return (
    <>
      <p className="result">{describeResult(standings, nameOf)}</p>
      <ol className="standings" aria-label="Final standings">
        {standings.map(({ playerId, rank, roundTotal, bonus, total }) => (
          <li key={playerId} className="card">
            <h2>
              <span>
                {rank}. {nameOf(playerId)}
              </span>
              <span>{total}</span>
            </h2>
            <dl>
              <dt>Rounds</dt>
              <dd>{roundTotal}</dd>
              <dt>Horizontal lines: {bonus.rows.length}</dt>
              <dd>{formatPoints(bonus.rows.length * ROW_BONUS)}</dd>
              <dt>Vertical lines: {bonus.columns.length}</dt>
              <dd>{formatPoints(bonus.columns.length * COLUMN_BONUS)}</dd>
              <dt>
                Complete colours: {bonus.colours.length}
                {bonus.colours.length > 0 && ` (${bonus.colours.join(', ')})`}
              </dt>
              <dd>{formatPoints(bonus.colours.length * COLOUR_BONUS)}</dd>
            </dl>
          </li>
        ))}
      </ol>
    </>
  );
}

function describeResult(standings: Standing[], nameOf: (id: string) => string): string {
  const winners = standings.filter(({ rank }) => rank === 1);
  const names = new Intl.ListFormat('en').format(winners.map(({ playerId }) => nameOf(playerId)));
  if (winners.length > 1) return `${names} share the victory.`;
  const tied = standings.some(({ rank, total }) => rank > 1 && total === winners[0]?.total);
  return tied ? `${names} wins the tie with more horizontal lines.` : `${names} wins!`;
}
