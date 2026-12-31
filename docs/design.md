# Azul Scorer: Design

Status: draft. The implementation breakdown is in [plan.md](plan.md).

## 1. Summary

A phone app (PWA) that scores the board game Azul. At the end of each round, each player moves their tiles onto their wall as usual and someone photographs the board. The app reads the wall and floor line, compares the wall with that player's previous one, and updates the score.

Three decisions shape the rest of the design:

1. **Recognition only has to answer "tile or no tile".** On the standard side of the board, each wall space accepts exactly one colour, so position gives the colour.
2. **Everything runs on the phone.** There is no server, account or per-photo cost, and it works without a connection.
3. **The player always confirms the reading.** A misread costs one tap to fix and never silently corrupts a score.

## 2. Scope

**In v1**

- Base game, 2–4 players, standard (coloured) wall
- Round scoring, floor penalties, end-of-game bonuses and tie-breaks
- Photo entry, plus full manual entry as a fallback
- Correcting any earlier round
- Resuming a game after closing the app; offline use; installing to the home screen

**Not in v1**

- The grey "variant" wall, which is planned for v2 (section 8)
- Expansions and the other Azul games
- Reading pattern lines, the score track or the central factory area
- Sync between phones, online play, or statistics across games

## 3. Using it

1. **New game:** enter player names. All walls start empty and all scores at 0.
2. **Each round, for each player:**
   1. Move completed pattern lines onto the wall. **Leave the floor line in place.**
   2. Photograph the board.
   3. Check the reading: a 5×5 grid with new tiles highlighted, the floor count, and the points for each tile. Tap a space to toggle it, or adjust the floor count.
   4. Confirm. The app shows the new score, and the floor line can be cleared.
3. **Next round:** available once every player is confirmed.
4. **Game end:** when a confirmed round leaves any player with a complete horizontal line, the app adds bonuses and shows final standings.

The one change to normal play is taking the photo *before* clearing the floor line. If someone forgets, they enter the floor count by hand.

The app asks for players in a fixed order and always shows whose board it expects. It does not try to recognise whose board is in the photo.

## 4. Scoring rules

### Wall pattern

With rows and columns numbered from 0, and colours ordered blue 0, yellow 1, red 2, black 3, white 4:

```
colour(row, col) = (col - row) mod 5
```

### Each round

New tiles are the spaces filled now but not in the previous wall. Score them **top row to bottom row**, adding each to the wall before scoring the next:

- `h` = length of the unbroken horizontal run containing the tile
- `v` = length of the unbroken vertical run containing the tile
- points = (`h` if `h > 1`) + (`v` if `v > 1`), or 1 if both are 1

A round adds at most one tile per row, so the before and after walls fully determine the scoring order. That is why comparing two photos is enough.

Then subtract the floor penalty. The seven floor spaces cost 1, 1, 2, 2, 2, 3, 3 from left to right. The first-player marker occupies a space like any tile. A score cannot drop below 0.

### End of game

| Achievement | Bonus |
|---|---|
| Each complete horizontal line | 2 |
| Each complete vertical line | 7 |
| Each colour with all 5 tiles placed | 10 |

The highest score wins. Ties go to the player with more complete horizontal lines; if still tied, the victory is shared.

### Worked example

Rows and columns are numbered from 1 here. The wall already has R2C2, R2C3 and R3C4. This round adds R2C4 and R4C4, with 3 floor spaces occupied.

| Step | Horizontal | Vertical | Points |
|---|---|---|---|
| R2C4 | 3 (C2–C4) | 2 (R2–R3) | +5 |
| R4C4 | 1 | 3 (R2–R4) | +3 |
| Floor | | | −4 |
| **Round** | | | **+4** |

### Consistency checks

These catch misreads, photos of the wrong board, and missed rounds:

- A tile from the previous wall is missing.
- A row gained more than one tile.

Either one blocks confirmation until it is resolved, and the affected spaces are highlighted. These checks cannot catch everything: a missed tile that breaks neither rule looks valid, which is why the confirmation step is mandatory.

## 5. Data model

Store what was observed and derive everything else.

```ts
type Colour = 'blue' | 'yellow' | 'red' | 'black' | 'white';
type Wall = (Colour | null)[][];          // 5×5

interface Observation {                   // one player, one round
  wall: Wall;
  floorCount: number;                     // 0–7
  source: 'photo' | 'manual';
}

interface Game {
  id: string;
  schemaVersion: number;
  createdAt: string;
  wallType: 'standard' | 'variant';       // always 'standard' in v1
  players: { id: string; name: string }[];
  rounds: Partial<Record<string, Observation>>[]; // keyed by player id; no entry until confirmed
}
```

- **Scores are never stored.** They are recomputed from the observations, so correcting round 2 automatically fixes every later total. If a correction makes a later round inconsistent, that round is flagged. So is any round after one that now ends the game. Final standings are withheld until every flag is resolved.
- **Walls store colours, not booleans,** although v1 derives the colour from position. Together with `wallType`, this lets v2 add the variant wall without a data migration.
- **Photos are discarded after confirmation** by default. An opt-in setting keeps them, with their confirmed readings, to improve recognition (section 6).

## 6. Recognition

```
photo → locate board → flatten perspective → crop 25 wall + 7 floor spaces
      → classify each as tile / empty → check against previous wall → confirm
```

### Locating the board

The viewfinder shows an outline to line the board up with, which gives approximate corners. The app then tries to refine them. If it isn't confident, it shows four draggable corner handles, so a photo is always usable.

From four corners, a perspective transform maps the board to a fixed-size image. Space positions come from a geometry file measured from a real board.

The transform is small enough to write directly. OpenCV.js would add a multi-megabyte download, so we adopt it only if corner refinement proves to need it.

### Classifying spaces

The difficulty is that empty spaces are *printed* in the colour of the tile that belongs there. Average colour alone may therefore be unreliable, especially under warm indoor light. Candidates, simplest first:

| Approach | For | Against |
|---|---|---|
| **A.** Hand-written features: saturation, contrast with the printed pattern, edges, compared with other spaces in the same photo | Tiny, explainable, needs little data | May be fragile under glare and shadow |
| **B.** Small neural network on space crops, run in the browser | More tolerant of lighting | Needs labelled crops and adds a runtime download |
| **C.** Cloud vision model | Little recognition code | Needs a connection, a server to protect the API key, and per-photo cost; photos leave the phone |

**Recommendation: ship v1 with A, move to B later if needed, and avoid C** because it gives up offline use. A suits v1 because it can be tuned with few photos; B becomes realistic once more have been collected. A spike on real photos tests A before any recognition UI is built (plan, milestone 3).

Each space gets a confidence value, and uncertain spaces are marked on the confirmation screen. The previous wall is used to *flag* contradictions, not to quietly overwrite the reading; otherwise a photo of the wrong board could look plausible.

The floor count is the number of occupied floor spaces. Floor spaces fill from the left, so a gap is flagged. The classifier must recognise the first-player marker as well as tiles.

### Accuracy target

What matters is how often a photo needs no correction, and per-space errors compound over 25 spaces:

| Per-space accuracy | Walls read perfectly (if errors are independent) |
|---|---|
| 99% | 78% |
| 99.8% | 95% |

| | v1 release | v1.1 target |
|---|---|---|
| Test photos | About 30 | About 100 |
| Walls | Average of at most 1 correction per photo | 95% need no correction |
| Floor counts | At least 80% correct | 90% correct |
| Processing time, mid-range phone | Under 2 seconds | Under 2 seconds |

The v1 bar is deliberately modest: photo entry must clearly beat tapping in the round by hand. Mandatory confirmation keeps scores correct even when a reading is not. These numbers are proposals to revisit after the spike.

### Test photos

**For v1, about 30 labelled photos** from at least 4 sessions, covering daylight, warm indoor light, some shadow or glare, and walls from empty to nearly full. That is 750 wall spaces: enough to tune simple features, but too few to verify a 95% whole-wall rate. Accuracy is therefore measured by holding out one session at a time and rotating through them all, and is reported as an estimate.

**After v1, the set grows through play.** With the opt-in setting on, each confirmed scan is saved on the phone as a photo with its corners and confirmed reading. The player exports these through the share sheet; nothing is uploaded automatically. At about 100 photos, some whole sessions are set aside as a fixed held-out set. Splitting by session matters because near-duplicate photos would inflate the result.

## 7. Architecture

| Concern | Choice | Reason |
|---|---|---|
| Language | TypeScript, strict | Shared types from recognition to UI |
| UI | React + Vite | Conventional and well supported |
| PWA | `vite-plugin-pwa` | Generates the manifest and offline cache |
| Storage | IndexedDB via `idb` | Structured, asynchronous, available offline |
| Image work | Canvas in a Web Worker | Keeps the UI responsive |
| Tests | Vitest, Playwright | Logic and full flows |
| Hosting | GitHub Pages | Static files over HTTPS, which camera access requires |

```
src/
  scoring/   pure functions: wall, round score, bonuses, checks
  game/      game state, derived scores, persistence
  vision/    geometry, flattening, classifier, worker
  capture/   camera, file picker, corner adjustment
  ui/        screens and components
```

`scoring/` imports nothing from the other modules. `vision/` takes an image and returns occupancy and confidence; it knows nothing about games or scores. Manual and photo entry both produce an `Observation`, so everything after confirmation is shared.

## 8. v2: the grey variant wall

On the grey side, a player may place a colour in any space of its row, as long as no colour repeats in a **row or column**. Tile scoring, floor penalties and bonuses are unchanged.

| Area | Change |
|---|---|
| Setup | Choose the standard or variant wall for the game |
| Checks | Also flag a repeated colour in a row or column, and a tile whose colour changed since the last round |
| Confirmation | Tapping a space chooses a colour instead of toggling it |
| Recognition | Read colour as well as occupancy |

If a completed pattern line has no legal space on the wall, its tiles go to the floor line. The app needs no special handling: it sees no new tile in that row and a higher floor count.

Empty spaces are not printed in tile colours, so spotting tiles may be easier than on the standard side. Telling colours apart under warm light is the new problem, with white, black and the grey background the likeliest confusions. Row and column rules help flag mistakes.

To prepare for this, v1 stores colours and `wallType`, keeps the colour pattern separate from the scoring functions, and records tile colours in test photo labels. Standard-side photos then supply colour examples for v2. v1 builds no variant UI.

## 9. Risks

| Risk | Response |
|---|---|
| Printed spaces are mistaken for tiles | Run the spike early; mandatory confirmation; approach B as fallback |
| Few photos make v1 accuracy look better than it is | Test across sessions; report as an estimate; collect more through play |
| Board edges are hard to find on some tables | Viewfinder outline and draggable corners |
| Camera is denied or unreliable, notably in installed iOS apps | File picker fallback, which opens the native camera; test on a real iPhone |
| Browser clears stored games | Request persistent storage; encourage installing |
| Board editions differ in layout or print | Keep geometry in data; support one edition first |
| Name and artwork belong to the publisher | Use original artwork, and keep the app personal; a public launch would need a different name |

## 10. Decisions

1. **Phones:** current iOS Safari and Android Chrome.
2. **Photos:** release v1 with a small set, then improve recognition with more.
3. **Walls:** standard in v1, grey variant in v2.
4. **Audience:** personal use, hosted at a public URL.

**Still to confirm:** which edition of the board to measure. v1 supports the one in the test photos.
