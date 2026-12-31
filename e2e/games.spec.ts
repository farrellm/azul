import { expect, test, type Page } from '@playwright/test';

async function createGame(page: Page, ...names: string[]) {
  await page.getByRole('link', { name: 'New game' }).click();
  for (const [index, name] of names.entries()) {
    await page.getByLabel(`Player ${index + 1}`).fill(name);
  }
  await page.getByRole('button', { name: 'Start game' }).click();
}

/** Saves a record directly. The app must have opened its database already. */
async function putRaw(page: Page, game: object) {
  await expect(page.getByText('No saved games yet.')).toBeVisible();
  await page.evaluate(
    (record) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('azul-scorer');
        request.onerror = () => reject(new Error('Could not open the database'));
        request.onsuccess = () => {
          const transaction = request.result.transaction('games', 'readwrite');
          transaction.objectStore('games').put(record);
          transaction.onerror = () => reject(new Error('Could not save the record'));
          transaction.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
    game,
  );
  await page.reload();
}

test('creates a game, closes the app and resumes', async ({ page, context }) => {
  await page.goto('./');
  await createGame(page, 'Ann', 'Bo', 'Cy');
  await expect(page.getByRole('heading', { name: 'Round 1' })).toBeVisible();
  await expect(page.getByText('Next board: Ann')).toBeVisible();
  await expect(page.getByRole('row', { name: 'Bo – 0' })).toBeVisible();
  await page.close();

  const reopened = await context.newPage();
  await reopened.goto('./');
  await reopened.getByRole('link', { name: 'Ann, Bo, Cy' }).click();
  await expect(reopened.getByRole('heading', { name: 'Round 1' })).toBeVisible();

  await reopened.reload();
  await expect(reopened.getByRole('row')).toHaveCount(4);
});

test('goes back from a new game to the home screen, not to setup', async ({ page }) => {
  await page.goto('./');
  await createGame(page, 'Ann', 'Bo');
  await expect(page.getByRole('heading', { name: 'Round 1' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Saved games' })).toBeVisible();
});

test('explains names it can’t accept', async ({ page }) => {
  await page.goto('./');
  await createGame(page, 'Ann');
  await expect(page.getByRole('alert')).toHaveText('Enter at least 2 names.');
  await page.getByLabel('Player 2').fill('ann ');
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByRole('alert')).toHaveText('Give each player a different name.');
});

test('deletes a game only once confirmed', async ({ page }) => {
  await page.goto('./');
  await createGame(page, 'Ann', 'Bo');
  await page.getByRole('link', { name: 'All games' }).click();
  const remove = page.getByRole('button', { name: 'Delete the game with Ann, Bo' });

  page.once('dialog', (dialog) => void dialog.dismiss());
  await remove.click();
  await expect(remove).toBeVisible();

  page.once('dialog', (dialog) => void dialog.accept());
  await remove.click();
  await expect(page.getByText('No saved games yet.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('No saved games yet.')).toBeVisible();
});

test('lists a game that can’t be read, and can delete it', async ({ page }) => {
  await page.goto('./');
  await putRaw(page, { id: 'future', schemaVersion: 99 });
  await expect(page.getByText('This game can’t be opened')).toBeVisible();

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('No saved games yet.')).toBeVisible();
});

test('shows the scores and next board of a game in progress', async ({ page }) => {
  const empty = [null, null, null, null, null];
  await page.goto('./');
  await putRaw(page, {
    id: 'started',
    schemaVersion: 1,
    createdAt: '2026-01-01T12:00:00.000Z',
    wallType: 'standard',
    players: [
      { id: 'a', name: 'Ann' },
      { id: 'b', name: 'Bartholomew-Maximilian Smythe' },
    ],
    rounds: [
      {
        a: {
          wall: [['blue', null, null, null, null], empty, empty, empty, empty],
          floorCount: 0,
          source: 'manual',
        },
      },
    ],
  });
  await page.getByRole('link', { name: /Ann.*Round 1/ }).click();
  await expect(page.getByText('Next board: Bartholomew')).toBeVisible();
  await expect(page.getByRole('row', { name: 'Ann +1 1' })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test('explains a link to a game that is gone', async ({ page }) => {
  await page.goto('./#/game/missing');
  await expect(page.getByRole('alert')).toHaveText('This game is no longer saved.');
});
