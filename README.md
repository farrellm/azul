# Azul Scorer

A phone app for scoring the board game Azul from photos of the player boards. It is at an early stage: see the [design](docs/design.md) and [plan](docs/plan.md).

**Open the app:** <https://farrellm.github.io/azul/>

## Development

Requires Node 22.12 or later; CI uses the version in `.nvmrc`.

```sh
npm install
npx playwright install chromium   # once, for the browser tests
npm run dev                       # development server
npm run check                     # lint, type check, unit and browser tests
```

`npm run e2e` builds the app and tests that production build. The service worker is not active in the development server; use `npm run build && npm run preview` to try offline behaviour.

## Deployment

Pushes to the default branch deploy to GitHub Pages once all checks pass. In the repository settings, set **Pages → Source** to **GitHub Actions** first.
