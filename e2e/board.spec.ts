import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'New game' }).click();
  await page.getByLabel('Player 1').fill('Ann');
  await page.getByLabel('Player 2').fill('Bo');
  await page.getByRole('button', { name: 'Start game' }).click();
});

/** Rows and columns are numbered from 1, as in the labels. */
const space = (page: Page, row: number, col: number) =>
  page.getByRole('button', { name: `Row ${row}, column ${col},` });
const enter = (page: Page) => page.getByRole('button', { name: 'Enter board' }).click();
const confirm = (page: Page) => page.getByRole('button', { name: 'Confirm' }).click();

test('plays a full round for two players', async ({ page }) => {
  await enter(page);
  await expect(page.getByRole('heading', { name: 'Ann' })).toBeVisible();
  await space(page, 1, 1).click();
  await space(page, 2, 1).click();
  await expect(space(page, 1, 1)).toHaveAccessibleName(
    'Row 1, column 1, blue: new tile, 1 point',
  );
  await expect(space(page, 2, 1)).toHaveText('+2');
  await page.getByRole('button', { name: 'One more on the floor' }).click();
  await expect(page.locator('.points')).toHaveText('Tiles+3Floor−1This round+2New total2');
  await confirm(page);

  await expect(page.getByText('Next board: Bo')).toBeVisible();
  await expect(page.getByRole('row', { name: 'Ann +2 2' })).toBeVisible();

  // A total can't drop below 0.
  await enter(page);
  await expect(page.getByRole('heading', { name: 'Bo' })).toBeVisible();
  const more = page.getByRole('button', { name: 'One more on the floor' });
  for (let count = 0; count < 7; count++) await more.click();
  await expect(more).toBeDisabled();
  await expect(page.locator('.points')).toHaveText('Tiles+0Floor−14This round−14New total0');
  await confirm(page);

  // The next round starts from the confirmed wall, and all of it was saved.
  await expect(page.getByRole('heading', { name: 'Round 2' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('row', { name: 'Ann – 2' })).toBeVisible();
  await enter(page);
  await expect(space(page, 2, 1)).toHaveAccessibleName('Row 2, column 1, white: tile');
  await space(page, 1, 2).click();
  await expect(page.locator('.points')).toHaveText('Tiles+2Floor0This round+2New total4');
});

test('blocks confirmation until problems are fixed', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Confirm' });
  await enter(page);
  await space(page, 3, 1).click();
  await space(page, 3, 4).click();
  await expect(page.getByRole('alert')).toContainText('Row 3 has 2 new tiles');
  await expect(space(page, 3, 1)).toHaveAccessibleName(/extra new tile/);
  await expect(button).toBeDisabled();
  await space(page, 3, 4).click();
  await expect(page.getByRole('alert')).toBeEmpty();
  await confirm(page);
  await enter(page);
  await confirm(page);

  await enter(page);
  await space(page, 3, 1).click();
  await expect(page.getByRole('alert')).toContainText('A tile from an earlier round is missing');
  await expect(space(page, 3, 1)).toHaveAccessibleName(/missing tile/);
  await expect(button).toBeDisabled();
  await space(page, 3, 1).click();
  await expect(button).toBeEnabled();
});

test('returns to the scoreboard without filling up the history', async ({ page }) => {
  await enter(page);
  await confirm(page);
  await expect(page.getByText('Next board: Bo')).toBeVisible();
  await enter(page);
  await page.getByRole('link', { name: 'Scoreboard' }).click();
  await expect(page.getByText('Next board: Bo')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Saved games' })).toBeVisible();
});

test('returns to the scoreboard from a board opened by its URL', async ({ page, context }) => {
  await expect(page.getByRole('heading', { name: 'Round 1' })).toBeVisible();
  const direct = await context.newPage();
  await direct.goto(`${page.url()}/board`);
  await confirm(direct);
  await expect(direct.getByText('Next board: Bo')).toBeVisible();
});
