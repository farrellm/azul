import { buildWall, standardColour, type Wall } from './wall';

/** Builds a standard wall for tests from five rows such as `'.##..'`. */
export function wallFrom(...rows: [string, string, string, string, string]): Wall {
  if (rows.some((row) => !/^[.#]{5}$/.test(row))) throw new Error('Each row needs 5 of . or #');
  return buildWall((space) => (rows[space.row]![space.col] === '#' ? standardColour(space) : null));
}
