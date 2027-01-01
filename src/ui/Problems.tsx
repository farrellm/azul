import type { Game } from '../game/game';
import type { GameScore } from '../game/scoreGame';
import type { RoundProblem } from '../scoring/round';
import { openRoute } from './route';

interface ProblemsProps {
  game: Game;
  score: GameScore;
  /** Called to delete the rounds after the one at this index. */
  onEndAt: (round: number) => void;
}

/** What to fix after a correction has left rounds that don't fit together. */
export function Problems({ game, score: { rounds, endRound }, onEndAt }: ProblemsProps) {
  // Rounds after the end are reported as a whole, since they may not belong at all.
  const boards = rounds.flatMap(({ players, afterEnd }, round) =>
    afterEnd
      ? []
      : game.players.flatMap((player) => {
          const problems = players[player.id]?.problems ?? [];
          return problems.length > 0 ? [{ round, player, problems }] : [];
        }),
  );
  const pastEnd = endRound !== null && rounds.length > endRound + 1;
  if (boards.length === 0 && !pastEnd) return null;

  return (
    <section className="card problems" aria-label="Rounds to check">
      <p>
        <strong>Some rounds don’t fit together.</strong> Scores may be wrong until this is fixed.
      </p>
      {boards.map(({ round, player, problems }) => (
        <div key={`${round}-${player.id}`}>
          <p>
            {player.name}, round {round + 1}: {problems.map(summarise).join('; ')}.
          </p>
          <button
            type="button"
            onClick={() =>
              openRoute({ screen: 'correction', id: game.id, round, playerId: player.id })
            }
          >
            Fix round {round + 1} for {player.name}
          </button>
        </div>
      ))}
      {pastEnd && (
        <div>
          <p>
            Round {endRound + 1} has a complete horizontal line, which ends the game, but there are
            boards after it. Correct round {endRound + 1} below, or delete what follows it.
          </p>
          <button type="button" onClick={() => onEndAt(endRound)}>
            Delete everything after round {endRound + 1}
          </button>
        </div>
      )}
    </section>
  );
}

function summarise(problem: RoundProblem): string {
  switch (problem.type) {
    case 'missing-tile':
      return problem.spaces.length === 1
        ? 'a tile from an earlier round is missing'
        : 'tiles from an earlier round are missing';
    case 'multiple-new-tiles-in-row':
      return `row ${problem.row + 1} gained ${problem.spaces.length} tiles`;
  }
}
