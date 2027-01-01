import { emptyWall, type Wall } from '../scoring/wall';
import type { Game, Observation } from './game';
import { scoreGame } from './scoreGame';

/** A player's board as it stood between rounds. */
export interface Board {
  wall: Wall;
  total: number;
}

/** A player's board just before a round: as last confirmed, or empty. */
export function boardBefore(game: Game, round: number, playerId: string): Board {
  const earlier = game.rounds.slice(0, round);
  const wall = earlier.findLast((observations) => observations[playerId])?.[playerId]?.wall;
  return {
    wall: wall ?? emptyWall(),
    total: scoreGame({ ...game, rounds: earlier }).totals[playerId] ?? 0,
  };
}

/**
 * A copy of the game with one board confirmed, replacing any earlier reading of
 * it. `round` may be the one after the last, which starts it.
 */
export function confirmBoard(
  game: Game,
  round: number,
  playerId: string,
  observation: Observation,
): Game {
  if (round < 0 || round > game.rounds.length) throw new RangeError(`No round at index ${round}`);
  const rounds = [...game.rounds];
  rounds[round] = { ...rounds[round], [playerId]: observation };
  return { ...game, rounds };
}

/** A copy of the game without the rounds that follow the one at index `round`. */
export function removeRoundsAfter(game: Game, round: number): Game {
  return { ...game, rounds: game.rounds.slice(0, round + 1) };
}
