import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { BUCKET, browsePath, encodeKey, test } from './support/fixtures';

type Listing = { prefixes: string[]; objects: { objectKey: string }[] };

/** Starts an HTML5 drag on the entry named `source` and moves it over the
 * entry named `target` without dropping, so the hover state can be checked. */
const dragOver = ({ source, target }: { source: string; target: string }) => {
  const entry = (name: string) => document.querySelector(`[aria-label="${name}"]`)!;
  const dataTransfer = new DataTransfer();
  entry(source).dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer }));
  for (const type of ['dragenter', 'dragover']) {
    entry(target).dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
  }
};

describe('drag and drop moves', { session: 'owner' }, () => {
  test('moves a file into a folder dropped onto', async ({ app, screen, api, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));

    await screen.getByRole('button', 'a.txt').dragTo(screen.getByRole('button', 'photos'));
    await screen.getByText('Moved "a.txt" to "photos"').waitFor();

    await expect(screen.getByRole('button', 'a.txt')).toHaveCount(0);
    const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix + 'photos/')}`);
    expect((await res.json<Listing>()).objects.map((o) => o.objectKey)).toEqual(['a.txt']);
  });

  test('moves the whole selection when a selected file is dragged', async ({ app, screen, api, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.put('b.txt');
    await folder.put('c.txt');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select a.txt').tap();
    await screen.getByRole('checkbox', 'Select b.txt').tap();

    await screen.getByRole('button', 'b.txt').dragTo(screen.getByRole('button', 'photos'));
    await screen.getByText('Moved 2 items to "photos"').waitFor();

    await expect(screen.getByRole('button', 'c.txt')).toBeVisible();
    await expect(screen.getByRole('button', 'a.txt')).toHaveCount(0);
    const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix + 'photos/')}`);
    expect((await res.json<Listing>()).objects.map((o) => o.objectKey)).toEqual(['a.txt', 'b.txt']);
  });

  test('moves a file up by dropping it on a breadcrumb', async ({ app, screen, api, bucketId, folder }) => {
    await folder.put('inner/deep.txt');
    const top = folder.prefix.slice(0, -1);
    await app.open(browsePath(bucketId, folder.prefix + 'inner/'));

    await screen.getByRole('button', 'deep.txt').dragTo(screen.getByRole('button', top));
    await screen.getByText(`Moved "deep.txt" to "${top}"`).waitFor();

    const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix)}`);
    expect((await res.json<Listing>()).objects.map((o) => o.objectKey)).toEqual(['deep.txt']);
  });

  test('moves a tile onto a folder tile in grid view', async ({ app, screen, api, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'Grid view').tap();
    const grid = screen.getByRole('list', 'Files and folders');
    await grid.waitFor();

    await grid.getByRole('button', 'a.txt').dragTo(grid.getByRole('button', 'photos'));
    await screen.getByText('Moved "a.txt" to "photos"').waitFor();

    const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix + 'photos/')}`);
    expect((await res.json<Listing>()).objects.map((o) => o.objectKey)).toEqual(['a.txt']);
  });

  test('highlights the folder under the dragged file', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'photos').waitFor();

    await browser.evaluate(dragOver, { source: 'a.txt', target: 'photos' });

    await expect(browser.locator('tr[data-drop-target]')).toHaveCount(1);
    await expect(browser.locator('tr[data-drop-target]')).toContainText('photos');
    await expect(browser.locator('tr[data-dragging]')).toContainText('a');
    await expect(screen.getByRole('status').filter({ hasText: 'Moving' })).toHaveText('Moving "a.txt" · drop onto a folder');
  });

  test('does not offer a dragged folder as a drop target for itself', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.mkdir('docs');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'photos').waitFor();

    await browser.evaluate(dragOver, { source: 'docs', target: 'docs' });

    await expect(browser.locator('tr[data-drop-target]')).toHaveCount(0);
    await expect(browser.locator('tr[data-droppable]')).toHaveCount(1);
    await expect(browser.locator('tr[data-droppable]')).toContainText('photos');
  });

  test('reports the files that could not be moved', async ({ app, screen, api, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.put('gone.txt');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select a.txt').tap();
    await screen.getByRole('checkbox', 'Select gone.txt').tap();
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'gone.txt')}?permanent=true`);

    await screen.getByRole('button', 'a.txt').dragTo(screen.getByRole('button', 'photos'));

    await expect(
      screen.getByText('Moved "a.txt", but "gone.txt" could not be moved.')
    ).toBeVisible({ timeout: 10_000 });
    await expect(screen.getByText('the file no longer exists')).toBeVisible();
    const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix + 'photos/')}`);
    expect((await res.json<Listing>()).objects.map((o) => o.objectKey)).toEqual(['a.txt']);
  });
});
