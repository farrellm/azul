import { completeRows, scoreBonus, type Bonus } from '../scoring/bonus';
import {
  applyRound,
  checkRound,
  scoreRound,
  type RoundProblem,
  type RoundScore,
} from '../scoring/round';
import { emptyWall, type Wall } from '../scoring/wall';
import type { Game } from './game';

export interface PlayerRound {
  score: RoundScore;
  /** Running total after this round, without end-of-game bonuses. */
  total: number;
  /** If there are any, the score is only provisional. */
  problems: RoundProblem[];
}

export interface GameRound {
  /** Keyed by player id. A player not yet confirmed has no entry. */
  players: Partial<Record<string, PlayerRound>>;
  /** Whether every player is confirmed. */
  complete: boolean;
  /** The game had already ended, so an earlier round or this one must be wrong. */
  afterEnd: boolean;
}

export interface Standing {
  playerId: string;
  /** 1 for the winner. Players who are still tied after the tie-break share a rank. */
  rank: number;
  /** Total from the rounds alone. */
  roundTotal: number;
  bonus: Bonus;
  /** Final score: round total plus bonuses. */
  total: number;
}

export interface GameScore {
  rounds: GameRound[];
  /** Current total for each player id, without end-of-game bonuses. */
  totals: Record<string, number>;
  /** Index of the round that ended the game, or `null` if it is still going. */
  endRound: number | null;
  /** Whether no round has problems, follows the end, or follows an incomplete round. */
  consistent: boolean;
  /** Best first. `null` until the game has ended and is consistent. */
  standings: Standing[] | null;
}

/** Derives every score in a game from its observations. */
export function scoreGame(game: Game): GameScore {
  const boards = game.players.map(({ id }) => ({ id, wall: emptyWall(), total: 0 }));
  let endRound: number | null = null;
  let consistent = true;

  const rounds = game.rounds.map((observations, index): GameRound => {
    const players: GameRound['players'] = {};
    let complete = true;
    for (const board of boards) {
      const observation = observations[board.id];
      if (!observation) {
        complete = false;
        continue;
      }
      const problems = checkRound(board.wall, observation.wall);
      const score = scoreRound(board.wall, observation.wall, observation.floorCount);
      board.wall = observation.wall;
      board.total = applyRound(board.total, score);
      players[board.id] = { score, total: board.total, problems };
      if (problems.length > 0) consistent = false;
    }

    const afterEnd = endRound !== null;
    const isLast = index === game.rounds.length - 1;
    if (afterEnd || (!complete && !isLast)) consistent = false;
    if (!afterEnd && complete && boards.some(({ wall }) => completeRows(wall).length > 0)) {
      endRound = index;
    }
    return { players, complete, afterEnd };
  });

  return {
    rounds,
    totals: Object.fromEntries(boards.map(({ id, total }) => [id, total])),
    endRound,
    consistent,
    standings: endRound !== null && consistent ? rankPlayers(boards) : null,
  };
}

/** Highest score first, then most complete horizontal lines. */
function rankPlayers(boards: { id: string; wall: Wall; total: number }[]): Standing[] {
  const results = boards.map(({ id, wall, total }) => {
    const bonus = scoreBonus(wall);
    return { playerId: id, roundTotal: total, bonus, total: total + bonus.points };
  });
  type Result = (typeof results)[number];
  const compare = (a: Result, b: Result) =>
    b.total - a.total || b.bonus.rows.length - a.bonus.rows.length;
  return results
    .map((result) => ({
      ...result,
      rank: 1 + results.filter((other) => compare(other, result) < 0).length,
    }))
    .sort(compare);
}
