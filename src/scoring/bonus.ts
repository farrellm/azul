import { COLOURS, hasTile, WALL_SIZE, type Colour, type Wall } from './wall';

export const ROW_BONUS = 2;
export const COLUMN_BONUS = 7;
export const COLOUR_BONUS = 10;

export interface Bonus {
  /** Indexes of the complete horizontal lines. */
  rows: number[];
  /** Indexes of the complete vertical lines. */
  columns: number[];
  /** Colours with all 5 tiles placed. */
  colours: Colour[];
  points: number;
}

const INDEXES = Array.from({ length: WALL_SIZE }, (_, index) => index);

/** Indexes of the complete horizontal lines. Any one of them ends the game. */
export function completeRows(wall: Wall): number[] {
  return INDEXES.filter((row) => INDEXES.every((col) => hasTile(wall, { row, col })));
}

/** End-of-game bonuses for a wall. */
export function scoreBonus(wall: Wall): Bonus {
  const rows = completeRows(wall);
  const columns = INDEXES.filter((col) => INDEXES.every((row) => hasTile(wall, { row, col })));
  const tiles = wall.flat();
  const colours = COLOURS.filter(
    (colour) => tiles.filter((tile) => tile === colour).length === WALL_SIZE,
  );
  const points =
    rows.length * ROW_BONUS + columns.length * COLUMN_BONUS + colours.length * COLOUR_BONUS;
  return { rows, columns, colours, points };
}
