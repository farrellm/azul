/** Points gained or lost, always with a sign. */
export function formatPoints(points: number): string {
  return points < 0 ? `−${-points}` : `+${points}`;
}
