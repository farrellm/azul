import { expect, test, type Page } from '@playwright/test';
import { putRaw } from './putRaw';

const COLOURS = ['blue', 'yellow', 'red', 'black', 'white'];

/** A board whose rows are filled from the left, by the given number of tiles. */
function board(...lengths: number[]) {
  const wall = Array.from({ length: 5 }, (_, row) =>
    Array.from({ length: 5 }, (_, col) =>
      col < (lengths[row] ?? 0) ? COLOURS[(col - row + 5) % 5] : null,
    ),
  );
  return { wall, floorCount: 0, source: 'manual' };
}

async function openGame(page: Page, rounds: object[]) {
  await page.goto('./');
  await putRaw(page, {
    id: 'saved',
    schemaVersion: 1,
    createdAt: '2026-01-01T12:00:00.000Z',
    wallType: 'standard',
    players: [
      { id: 'a', name: 'Ann' },
      { id: 'b', name: 'Bo' },
    ],
    rounds,
  });
  await page.getByRole('link', { name: 'Ann, Bo' }).click();
}

const space = (page: Page, row: number, col: number) =>
  page.getByRole('button', { name: `Row ${row}, column ${col},` });
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirm' }).click();
const standings = (page: Page) =>
  page.getByRole('list', { name: 'Final standings' }).getByRole('listitem');

test('plays a game to the end and corrects an early round', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByLabel('Player 1').fill('Ann');
  await page.getByLabel('Player 2').fill('Bo');
  await page.getByRole('button', { name: 'Start game' }).click();

  // Ann fills row 1 and Bo fills row 5, but Bo's floor costs 1 in round 5.
  for (let round = 1; round <= 5; round++) {
    await expect(page.getByRole('heading', { name: `Round ${round}` })).toBeVisible();
    await page.getByRole('button', { name: 'Enter board' }).click();
    await space(page, 1, round).click();
    await confirm(page);
    await expect(page.getByText('Next board: Bo')).toBeVisible();
    await page.getByRole('button', { name: 'Enter board' }).click();
    await space(page, 5, round).click();
    if (round === 5) await page.getByRole('button', { name: 'One more on the floor' }).click();
    await confirm(page);
  }

  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await expect(page.getByText('Ann wins!')).toBeVisible();
  await expect(standings(page)).toHaveText([
    '1. Ann17Rounds15Horizontal lines: 1+2Vertical lines: 0+0Complete colours: 0+0',
    '2. Bo16Rounds14Horizontal lines: 1+2Vertical lines: 0+0Complete colours: 0+0',
  ]);

  // Ann had 3 tiles on the floor in round 2: 1 + 2 - 4 stops at 0, not 3.
  await page.getByRole('button', { name: 'Correct round 2 for Ann: +2, total 3' }).click();
  await expect(page.getByText('Round 2')).toBeVisible();
  await expect(space(page, 1, 2)).toHaveText('+2');
  for (let count = 0; count < 3; count++) {
    await page.getByRole('button', { name: 'One more on the floor' }).click();
  }
  await confirm(page);

  await expect(page.getByText('Bo wins!')).toBeVisible();
  await expect(standings(page)).toHaveText([/^1\. Bo16/, /^2\. Ann14Rounds12/]);
  await expect(
    page.getByRole('button', { name: 'Correct round 3 for Ann: +3, total 3' }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText('Bo wins!')).toBeVisible();

  await page.goBack();
  await expect(page.getByRole('link', { name: /Ann, Bo.*Finished/ })).toBeVisible();
});

test('leads through the rounds that a correction leaves inconsistent', async ({ page }) => {
  await openGame(page, [
    { a: board(1), b: board() },
    { a: board(2), b: board() },
  ]);
  const problems = page.getByRole('region', { name: 'Rounds to check' });
  await expect(page.getByRole('heading', { name: 'Round 3' })).toBeVisible();
  await expect(problems).toBeHidden();

  await page.getByRole('button', { name: 'Correct round 1 for Ann' }).click();
  await space(page, 3, 1).click();
  await confirm(page);
  await expect(problems).toContainText('Ann, round 2: a tile from an earlier round is missing.');
  await expect(
    page.getByRole('button', { name: /Correct round 2 for Ann.*needs checking/ }),
  ).toBeVisible();

  await problems.getByRole('button', { name: 'Fix round 2 for Ann' }).click();
  await expect(page.getByRole('button', { name: 'Confirm' })).toBeDisabled();
  await space(page, 3, 1).click();
  await confirm(page);
  await expect(page.getByRole('heading', { name: 'Round 3' })).toBeVisible();
  await expect(problems).toBeHidden();
});

test('deletes boards entered after a correction ends the game', async ({ page }) => {
  await openGame(page, [
    { a: board(1), b: board() },
    { a: board(2), b: board() },
    { a: board(3), b: board() },
    { a: board(4), b: board() },
    { a: board(4), b: board() },
    { a: board(4) },
  ]);
  await page.getByRole('button', { name: 'Correct round 5 for Ann' }).click();
  await space(page, 1, 5).click();
  await confirm(page);

  await expect(page.getByRole('heading', { name: 'Game over' })).toBeVisible();
  await expect(standings(page)).toHaveCount(0);
  const remove = page.getByRole('button', { name: 'Delete everything after round 5' });
  page.once('dialog', (dialog) => void dialog.dismiss());
  await remove.click();
  await expect(remove).toBeVisible();

  page.once('dialog', (dialog) => void dialog.accept());
  await remove.click();
  await expect(page.getByText('Ann wins!')).toBeVisible();
  await page.reload();
  await expect(standings(page)).toHaveText([/^1\. Ann17/, /^2\. Bo0/]);
});

test('can’t correct a board that hasn’t been entered', async ({ page }) => {
  await openGame(page, [{ a: board(1) }]);
  await expect(page.getByText('Next board: Bo')).toBeVisible();
  await page.goto('./#/game/saved/round/1/b');
  await expect(page.getByText('This board hasn’t been entered yet.')).toBeVisible();
});
