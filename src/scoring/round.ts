import { buildWall, hasTile, WALL_SIZE, type Space, type Wall } from './wall';

/** The cost of each floor space, from left to right. */
export const FLOOR_COSTS: readonly number[] = [1, 1, 2, 2, 2, 3, 3];

export interface WallComparison {
  /** Spaces filled now but not before, in scoring order: top row to bottom row. */
  added: Space[];
  /** Spaces filled before but not now. */
  missing: Space[];
}

export interface TileScore extends Space {
  /** Length of the unbroken horizontal run containing the tile. */
  horizontal: number;
  /** Length of the unbroken vertical run containing the tile. */
  vertical: number;
  points: number;
}

export interface RoundScore {
  tiles: TileScore[];
  tilePoints: number;
  /** Points lost to the floor line, as a positive number. */
  floorPenalty: number;
  /** Tile points less the floor penalty. Can be negative. */
  change: number;
}

export type RoundProblem =
  | { type: 'missing-tile'; spaces: Space[] }
  | { type: 'multiple-new-tiles-in-row'; row: number; spaces: Space[] };

export function compareWalls(previous: Wall, current: Wall): WallComparison {
  const added: Space[] = [];
  const missing: Space[] = [];
  for (let row = 0; row < WALL_SIZE; row++) {
    for (let col = 0; col < WALL_SIZE; col++) {
      const space = { row, col };
      const before = hasTile(previous, space);
      const now = hasTile(current, space);
      if (now && !before) added.push(space);
      if (before && !now) missing.push(space);
    }
  }
  return { added, missing };
}

/** Problems that must be resolved before a round can be confirmed. */
export function checkRound(previous: Wall, current: Wall): RoundProblem[] {
  const { added, missing } = compareWalls(previous, current);
  const problems: RoundProblem[] = [];
  if (missing.length > 0) problems.push({ type: 'missing-tile', spaces: missing });
  for (let row = 0; row < WALL_SIZE; row++) {
    const spaces = added.filter((space) => space.row === row);
    if (spaces.length > 1) problems.push({ type: 'multiple-new-tiles-in-row', row, spaces });
  }
  return problems;
}

export function floorPenalty(floorCount: number): number {
  if (!Number.isInteger(floorCount) || floorCount < 0 || floorCount > FLOOR_COSTS.length) {
    throw new RangeError(`Floor count must be a whole number from 0 to ${FLOOR_COSTS.length}`);
  }
  return FLOOR_COSTS.slice(0, floorCount).reduce((sum, cost) => sum + cost, 0);
}

/**
 * Scores one player's round. The result is only meaningful as a final score if
 * `checkRound` finds no problems; otherwise it is a provisional value in which
 * missing tiles don't count and new tiles in the same row score left to right.
 */
export function scoreRound(previous: Wall, current: Wall, floorCount: number): RoundScore {
  const { added } = compareWalls(previous, current);

  const tiles = added.map((tile, index): TileScore => {
    // The wall as it stood when this tile was placed: without the later ones.
    const later = added.slice(index + 1);
    const wall = buildWall((space) =>
      later.some(({ row, col }) => row === space.row && col === space.col)
        ? null
        : (current[space.row]?.[space.col] ?? null),
    );
    const horizontal = runLength(wall, tile, 0, 1);
    const vertical = runLength(wall, tile, 1, 0);
    const points = (horizontal > 1 ? horizontal : 0) + (vertical > 1 ? vertical : 0) || 1;
    return { ...tile, horizontal, vertical, points };
  });

  const tilePoints = tiles.reduce((sum, tile) => sum + tile.points, 0);
  const penalty = floorPenalty(floorCount);
  return { tiles, tilePoints, floorPenalty: penalty, change: tilePoints - penalty };
}

/** The new total after a round. A total cannot drop below 0. */
export function applyRound(total: number, round: RoundScore): number {
  return Math.max(0, total + round.change);
}

/** Length of the unbroken run through a tile, along one axis in both directions. */
function runLength(wall: Wall, tile: Space, rowStep: number, colStep: number): number {
  let length = 1;
  for (const direction of [-1, 1]) {
    let { row, col } = tile;
    while (hasTile(wall, { row: (row += direction * rowStep), col: (col += direction * colStep) })) {
      length++;
    }
  }
  return length;
}
