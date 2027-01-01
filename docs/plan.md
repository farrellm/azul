# Azul Scorer: Plan

Implements [design.md](design.md). Each numbered item is one PR that leaves the main branch working and deployable. Finished items are marked ✅.

## Milestones

| # | Milestone | Result | PRs |
|---|---|---|---|
| 1 ✅ | Foundation and rules | Deployed shell; complete, tested scoring | 1–3 |
| 2 ✅ | Manual scorer | **Usable at the table**, without photos | 4–7 |
| 3 | Recognition spike | First classifier, with measured accuracy | 8–10 |
| 4 | Photo scoring | **The app as envisioned** | 11–14 |
| 5 | **v1.0 release** | Reliable on real phones; collects photos for improvement | 15–16 |
| 6 | **v1.1:** better recognition | Accuracy target met on about 100 photos | 17–18 |
| 7 | **v2.0:** grey variant wall | Both sides of the board supported | 19–22 |

Manual entry comes first because photo scoring needs the same confirmation grid, scoring and storage. It also leaves a useful app if recognition proves difficult.

Recognition is the main risk, so milestone 3 can start right after PR 1, in parallel with milestone 2. **Test photos can be taken now;** they need no code. About 30 are enough for v1.

```
1 ─┬─ 2 ─ 3 ─ 4 ─ 5 ─ 6 ─ 7 ────────┐
   └─ 8 ─ 9 ─ 10 ─────────── 11 ─ 12 ┴─ 13 ─ 14 ─ 15 ─ 16

16 ─┬─ 17 ─ 18 ──────┐
    └─ 19 ─ 20 ─ 21 ─┴─ 22
```

## Milestone 1: Foundation and rules

### ✅ PR 1: Project scaffold
- Vite, React, strict TypeScript, linting, Vitest and Playwright
- CI running lint, type check, tests and build; deployment to GitHub Pages
- Minimal web manifest and offline cache

**Done when:** CI passes, and the deployed page installs on a phone and opens in airplane mode.

### ✅ PR 2: Round scoring
- Wall types and the fixed colour pattern
- Wall comparison, tile scoring, floor penalty and the floor at 0
- Consistency checks: missing tile, more than one new tile in a row

**Done when:** tests cover the design's worked example, isolated tiles, runs in both directions, tiles that join two runs, every floor count from 0 to 7, and both checks.

### ✅ PR 3: Full-game scoring
- `Game` and `Observation` types, including `wallType`, with scores derived across rounds
- End-of-game detection, bonuses and tie-breaks

**Done when:** a complete hand-scored game reproduces its known totals, and tests show that changing an early round updates later ones or flags them as inconsistent.

## Milestone 2: Manual scorer

### ✅ PR 4: Storage
- Save, load, list and delete games in IndexedDB, with a schema version
- A function to request persistent storage, for PR 5 to call

**Done when:** a game survives a reload, and an unknown schema version gives a clear error without losing data.

### ✅ PR 5: Game setup and scoreboard
- Home screen: new game, resume, delete, including games that can't be read
- Request persistent storage when a game is created
- Player entry for 2–4 players
- Scoreboard with round, totals and whose board is next

**Done when:** a game can be created, closed and resumed on a phone-sized screen.

### ✅ PR 6: Board entry and confirmation
- Tappable 5×5 wall with new tiles highlighted, and a floor counter
- Live points for each tile and the round total
- Highlighted check failures that block confirmation

**Done when:** a Playwright test plays a full round for two players. This screen takes an `Observation` as input so photo entry can reuse it.

### ✅ PR 7: Finishing and correcting games
- Final standings with a bonus breakdown
- Round history, with editing of any earlier round

**Done when:** a Playwright test plays a game to the end, corrects an early round and sees the right final result.

> **Checkpoint:** use it for a real game. Fix problems with the flow before adding photos.

## Milestone 3: Recognition spike

### PR 8: Test photos and labels
- Capture guide and label format: corners, wall tiles with colours, floor count, lighting, session
- A small labelling tool for development use
- About 30 labelled photos from at least 4 sessions

**Needs from you:** the photos.
**Done when:** a script validates every label and reports coverage by lighting and wall fullness. Decide here whether photos live in the repo or in separate storage, based on total size and whether the repo is public.

### PR 9: Board flattening
- Perspective transform from four corners
- Measured board geometry; crops for 25 wall and 7 floor spaces

**Done when:** using labelled corners, contact sheets show every crop centred on its space in every test photo.

### PR 10: First classifier
- Hand-written feature classifier (approach A)
- Evaluation script that holds out one session at a time and reports corrections per photo, per-space accuracy and floor accuracy
- Results and decision recorded in `docs/recognition.md`

**Done when:** results are recorded for every session, with the most common mistakes identified.

> **Decision point:** the v1 bar is an average of at most 1 wall correction per photo and at least 80% of floor counts correct. If A misses it, first try tighter capture guidance and better features, then more photos. The neural network (approach B) waits for milestone 6, when there is enough data to train it.

## Milestone 4: Photo scoring

### PR 11: Recognition in the app
- Chosen classifier in a Web Worker with a typed interface: image and corners in, occupancy and confidence out
- Accuracy regression test in CI on a small photo subset

**Done when:** browser results match the evaluation script, and processing takes under 2 seconds on a real mid-range phone.

### PR 12: Photo input and corner adjustment
- File picker that opens the native camera, handling photo rotation and large images
- Four draggable corners with a flattened preview

**Done when:** a photo from an iPhone and one from an Android phone can each be flattened correctly.

### PR 13: Photo to score
- Connect photo, recognition and the confirmation screen from PR 6
- Mark uncertain spaces; compare with the previous wall
- Option to retake or switch to manual entry at any point

**Done when:** a Playwright test scores a round from fixture photos, including one that needs a correction. **This is the first complete version of the idea.**

### PR 14: Live viewfinder and automatic corners
- In-app camera with a board outline
- Corner refinement, falling back to handles when confidence is low
- File picker fallback when the camera is unavailable or denied

**Done when:** accuracy using automatic corners is measured on the test photos and reported next to accuracy using labelled corners, and most well-framed photos need no corner adjustment.

## Milestone 5: v1.0 release

### PR 15: Phone reliability
- Prompt to update when a new version is available, never in the middle of a round
- Offline test of the whole photo flow, including classifier files
- Accessibility: labels, contrast, and tile states not shown by colour alone
- Fixes from testing on real iOS and Android devices

**Done when:** a full game can be scored in airplane mode on both platforms.

### PR 16: Photo collection and v1.0
- Opt-in setting to keep each scanned photo with its corners, the app's reading and the confirmed reading
- Export through the phone's share sheet, and a control to delete saved photos
- Short in-app help, including "photograph before clearing the floor line"
- README and version 1.0

**Done when:** exported scans can be added to the test set without relabelling, and a real game has been scored by photo from start to finish.

## Milestone 6: v1.1, better recognition

Starts once normal play has brought the set to about 100 photos.

### PR 17: Larger test set
- Import exported scans, checking their labels
- Set aside whole sessions as a fixed held-out set
- Measure the v1.0 classifier on it as the baseline

**Needs from you:** exported scans from real games, in varied lighting.
**Done when:** `docs/recognition.md` has the baseline and a ranked list of causes of mistakes.

### PR 18: Improved classifier
- Fix the main causes found in PR 17
- Train a small neural network (approach B) if improved features still miss the target
- Raise the accuracy threshold in CI

**Done when:** 95% of held-out walls and 90% of floor counts need no correction, still in under 2 seconds and offline. If the target is missed, ship any improvement over the baseline and record what remains.

## Milestone 7: v2.0, grey variant wall

PRs 19 and 20 don't depend on milestone 6 and can start any time after v1.0.

### PR 19: Variant rules
- Checks for repeated colours in a row or column, and for tiles that change colour
- Colour bonuses from the colours actually placed

**Done when:** a complete hand-scored variant game reproduces its known totals, and all standard-wall tests still pass.

### PR 20: Variant manual entry
- Choice of wall at game setup
- Colour picker on the confirmation grid, offering only legal colours for each space

**Done when:** a Playwright test plays a variant game to the end by hand. **The grey side is usable from here,** without photos.

### PR 21: Colour recognition
- About 30 labelled photos of the grey side, from at least 4 sessions
- Grey-side geometry, if it differs, and occupancy detection
- Colour classifier, using tiles from the standard-side photos as extra examples

**Needs from you:** the grey-side photos.
**Done when:** results by colour and lighting are recorded, with an average of at most 1 wall correction per photo.

### PR 22: Variant photo scoring and v2.0
- Connect colour readings to the confirmation screen, marking uncertain colours
- Extend photo collection to the grey side

**Done when:** a real variant game has been scored by photo from start to finish, and standard-side accuracy has not dropped.

## Later

Additional board editions, game history and statistics, expansions.
