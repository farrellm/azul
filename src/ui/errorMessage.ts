import { UnsupportedVersionError } from '../game/storage';

/** Explains a storage failure to the player. */
export function errorMessage(error: unknown): string {
  if (error instanceof UnsupportedVersionError) return error.message;
  const detail = error instanceof Error ? error.message : String(error);
  return `Saved games aren’t available: ${detail}`;
}
