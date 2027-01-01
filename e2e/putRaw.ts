import { expect, type Page } from '@playwright/test';

/** Saves a record directly. The app must have opened its database already. */
export async function putRaw(page: Page, game: object) {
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
