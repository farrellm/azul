import type { Wall } from '../scoring/wall';

/** One player's board at the end of one round, before the floor line is cleared. */
export interface Observation {
  wall: Wall;
  /** Occupied floor spaces, 0–7. */
  floorCount: number;
  source: 'photo' | 'manual';
}

export interface Player {
  id: string;
  name: string;
}

/** What was observed. Scores are derived by `scoreGame`, never stored. */
export interface Game {
  id: string;
  schemaVersion: number;
  createdAt: string;
  /** Always `'standard'` in v1. */
  wallType: 'standard' | 'variant';
  players: Player[];
  /** Keyed by player id. A player not yet confirmed in a round has no entry. */
  rounds: Partial<Record<string, Observation>>[];
}
