export const WALL_SIZE = 5;

/** In pattern order: `COLOURS[0]` is the colour of the top-left space. */
export const COLOURS = ['blue', 'yellow', 'red', 'black', 'white'] as const;

export type Colour = (typeof COLOURS)[number];

/** 5×5, indexed `wall[row][col]` from the top left. `null` is an empty space. */
export type Wall = readonly (readonly (Colour | null)[])[];

export interface Space {
  row: number;
  col: number;
}

/** The colour printed on a space of the standard wall. */
export function standardColour({ row, col }: Space): Colour {
  return COLOURS[(col - row + WALL_SIZE) % WALL_SIZE]!;
}

/** Builds a wall by choosing the content of each space. */
export function buildWall(content: (space: Space) => Colour | null): Wall {
  return Array.from({ length: WALL_SIZE }, (_, row) =>
    Array.from({ length: WALL_SIZE }, (_, col) => content({ row, col })),
  );
}

export function emptyWall(): Wall {
  return buildWall(() => null);
}

/** Whether a space holds a tile. Spaces outside the wall do not. */
export function hasTile(wall: Wall, { row, col }: Space): boolean {
  return (wall[row]?.[col] ?? null) !== null;
}
