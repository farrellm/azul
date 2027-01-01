import { closeRoute, routeHash, type Route } from './route';

/** Leaves a board without saving it. */
export function ScoreboardLink({ id }: { id: string }) {
  const scoreboard: Route = { screen: 'game', id };
  return (
    <a
      href={routeHash(scoreboard)}
      onClick={(event) => {
        event.preventDefault();
        closeRoute(scoreboard);
      }}
    >
      ‹ Scoreboard
    </a>
  );
}
