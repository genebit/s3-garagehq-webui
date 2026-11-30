import { readFile } from 'node:fs/promises';
import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { BUCKET, browsePath, encodeKey, test } from './support/fixtures';
import { readZip } from './support/zip';

describe('zip downloads', { session: 'owner' }, () => {
  test('downloads the selected files as one zip', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('a.txt', 'alpha');
    await folder.put('b.txt', 'bravo');
    await folder.put('c.txt', 'charlie');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select a.txt').tap();
    await screen.getByRole('checkbox', 'Select b.txt').tap();

    const file = await browser.waitForDownload(() =>
      screen.getByRole('button', 'Download ZIP').tap()
    );

    expect(file.suggestedFilename).toBe(`${folder.prefix.slice(0, -1)}.zip`);
    expect(readZip(await readFile(file.absolutePath))).toEqual({ 'a.txt': 'alpha', 'b.txt': 'bravo' });
    await expect(screen.getByText(`Downloading "${file.suggestedFilename}"`)).toBeVisible();
  });

  test('keeps the folder structure of selected folders', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('docs/one.txt', 'one');
    await folder.put('docs/sub/two.txt', 'two');
    await folder.mkdir('docs/empty');
    await folder.put('top.txt', 'top');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select docs').tap();
    await screen.getByRole('checkbox', 'Select top.txt').tap();

    const file = await browser.waitForDownload(() =>
      screen.getByRole('button', 'Download ZIP').tap()
    );

    expect(readZip(await readFile(file.absolutePath))).toEqual({
      'docs/': '',
      'docs/empty/': '',
      'docs/one.txt': 'one',
      'docs/sub/two.txt': 'two',
      'top.txt': 'top',
    });
  });

  test('downloads a folder from its menu', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('photos/beach.txt', 'sand');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('row').filter({ hasText: 'photos' }).getByRole('button', 'More actions').tap();

    const file = await browser.waitForDownload(() =>
      screen.getByRole('menuitem', 'Download as ZIP').tap()
    );

    expect(file.suggestedFilename).toBe('photos.zip');
    expect(readZip(await readFile(file.absolutePath))).toEqual({ 'photos/': '', 'photos/beach.txt': 'sand' });
  });

  test('reports selected files that no longer exist', async ({ app, screen, api, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.put('gone.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select a.txt').tap();
    await screen.getByRole('checkbox', 'Select gone.txt').tap();
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'gone.txt')}?permanent=true`);

    await screen.getByRole('button', 'Download ZIP').tap();

    await expect(screen.getByText("Couldn't create the ZIP")).toBeVisible();
    await expect(screen.getByText(/"gone.txt" no longer exists;/)).toBeVisible();
  });
});
