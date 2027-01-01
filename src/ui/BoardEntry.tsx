import { useState } from 'react';
import type { Board } from '../game/board';
import type { Observation } from '../game/game';
import {
  applyRound,
  checkRound,
  FLOOR_COSTS,
  scoreRound,
  type RoundProblem,
} from '../scoring/round';
import { buildWall, hasTile, standardColour, type Space } from '../scoring/wall';
import { formatPoints } from './formatPoints';

interface BoardEntryProps {
  /** The player's board before this round. */
  previous: Board;
  /** The reading to start from, whether from a photo or by hand. */
  initial: Observation;
  /** What to do on this screen. */
  hint: string;
  saving: boolean;
  /** Only called with a reading that passes every check. */
  onConfirm: (observation: Observation) => void;
}

/** Shows a reading of a standard board, with its score, to correct and confirm. */
export function BoardEntry({ previous, initial, hint, saving, onConfirm }: BoardEntryProps) {
  const [observation, setObservation] = useState(initial);
  const { wall, floorCount } = observation;
  const problems = checkRound(previous.wall, wall);
  const score = scoreRound(previous.wall, wall, floorCount);
  const valid = problems.length === 0;

  function toggle(space: Space) {
    setObservation({
      ...observation,
      wall: buildWall((other) => {
        const tile = wall[other.row]?.[other.col] ?? null;
        if (!sameSpace(space, other)) return tile;
        return tile === null ? standardColour(space) : null;
      }),
    });
  }

  function describeSpace(space: Space): { state: string; mark: string; label: string } {
    const filled = hasTile(wall, space);
    if (problems.some(({ spaces }) => spaces.some((other) => sameSpace(space, other)))) {
      const label = filled ? 'extra new tile' : 'missing tile';
      return { state: `${filled ? 'filled' : 'empty'} problem`, mark: '!', label };
    }
    if (!filled) return { state: 'empty', mark: '', label: 'empty' };
    const tile = score.tiles.find((other) => sameSpace(space, other));
    if (!tile) return { state: 'filled', mark: '', label: 'tile' };
    // With a problem elsewhere on the wall, these points could still change.
    if (!valid) return { state: 'filled new', mark: '', label: 'new tile' };
    return {
      state: 'filled new',
      mark: formatPoints(tile.points),
      label: `new tile, ${tile.points} ${tile.points === 1 ? 'point' : 'points'}`,
    };
  }

  return (
    <>
      <p>{hint}</p>
      <div className="wall" role="group" aria-label="Wall">
        {wall.flatMap((tiles, row) =>
          tiles.map((_, col) => {
            const { state, mark, label } = describeSpace({ row, col });
            const colour = standardColour({ row, col });
            return (
              <button
                key={`${row}-${col}`}
                type="button"
                className={`space ${colour} ${state}`}
                aria-label={`Row ${row + 1}, column ${col + 1}, ${colour}: ${label}`}
                onClick={() => toggle({ row, col })}
              >
                {mark}
              </button>
            );
          }),
        )}
      </div>

      <div className="floor" role="group" aria-label="Floor line">
        <div>
          Floor line
          <br />
          <small>Count the first-player marker too</small>
        </div>
        <button
          type="button"
          aria-label="One fewer on the floor"
          disabled={floorCount === 0}
          onClick={() => setObservation({ ...observation, floorCount: floorCount - 1 })}
        >
          −
        </button>
        <output aria-label="Floor count">{floorCount}</output>
        <button
          type="button"
          aria-label="One more on the floor"
          disabled={floorCount === FLOOR_COSTS.length}
          onClick={() => setObservation({ ...observation, floorCount: floorCount + 1 })}
        >
          +
        </button>
      </div>

      <div role="alert">
        {problems.map((problem) => (
          <p key={problem.type === 'missing-tile' ? 'missing' : problem.row}>
            {explain(problem)}
          </p>
        ))}
      </div>

      <dl className="card points">
        <dt>Tiles</dt>
        <dd>{valid ? formatPoints(score.tilePoints) : '–'}</dd>
        <dt>Floor</dt>
        <dd>{score.floorPenalty === 0 ? '0' : formatPoints(-score.floorPenalty)}</dd>
        <dt>This round</dt>
        <dd>{valid ? formatPoints(score.change) : '–'}</dd>
        <dt>New total</dt>
        <dd>{valid ? applyRound(previous.total, score) : '–'}</dd>
      </dl>

      <button
        type="button"
        className="primary"
        disabled={!valid || saving}
        onClick={() => onConfirm(observation)}
      >
        Confirm
      </button>
    </>
  );
}

function sameSpace(a: Space, b: Space): boolean {
  return a.row === b.row && a.col === b.col;
}

function explain(problem: RoundProblem): string {
  switch (problem.type) {
    case 'missing-tile':
      return problem.spaces.length === 1
        ? 'A tile from an earlier round is missing. Tap the marked space to put it back.'
        : 'Tiles from an earlier round are missing. Tap the marked spaces to put them back.';
    case 'multiple-new-tiles-in-row':
      return `Row ${problem.row + 1} has ${problem.spaces.length} new tiles, but a row can only gain one each round.`;
  }
}
