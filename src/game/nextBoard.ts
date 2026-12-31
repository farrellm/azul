import type { Game, Player } from './game';
import { scoreGame } from './scoreGame';

export interface NextBoard {
  /** Index of the round. Equal to `game.rounds.length` when it starts a new one. */
  round: number;
  player: Player;
}

/**
 * The board the app expects next: the first one not yet confirmed, in player
 * order. `null` once the game has ended.
 */
export function nextBoard(game: Game): NextBoard | null {
  const { endRound } = scoreGame(game);
  // Rounds after the end are mistakes, so they are never waiting for a board.
  const rounds = endRound === null ? [...game.rounds, {}] : game.rounds.slice(0, endRound);
  for (const [round, observations] of rounds.entries()) {
    const player = game.players.find(({ id }) => !observations[id]);
    if (player) return { round, player };
  }
  return null;
}
