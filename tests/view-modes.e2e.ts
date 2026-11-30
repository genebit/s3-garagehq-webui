import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { browsePath, test } from './support/fixtures';

describe('object browser layouts', { session: 'owner' }, () => {
  test('shows files and folders as tiles in grid view', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('notes.txt');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'notes.txt').waitFor();

    await screen.getByRole('button', 'Grid view').tap();

    await expect(screen.getByRole('button', 'Grid view')).toHaveAttribute('aria-pressed', 'true');
    await expect(screen.getByRole('button', 'List view')).toHaveAttribute('aria-pressed', 'false');
    const grid = screen.getByRole('list', 'Files and folders');
    await expect(grid.getByRole('listitem')).toHaveCount(2);
    await expect(grid.getByRole('button', 'photos')).toBeVisible();
    await expect(grid.getByRole('button', 'notes.txt')).toBeVisible();
    await expect(browser.locator('table')).toHaveCount(0);
  });

  test('returns to the table in list view', async ({ app, screen, bucketId, folder }) => {
    await folder.put('notes.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'Grid view').tap();
    await screen.getByRole('list', 'Files and folders').waitFor();

    await screen.getByRole('button', 'List view').tap();

    await expect(screen.getByRole('button', 'List view')).toHaveAttribute('aria-pressed', 'true');
    await expect(screen.getByRole('table')).toBeVisible();
    await expect(screen.getByRole('row').filter({ hasText: 'notes' })).toBeVisible();
  });

  test('keeps grid view when opening a folder', async ({ app, screen, bucketId, folder }) => {
    await folder.put('photos/beach.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'Grid view').tap();
    await screen.getByRole('list', 'Files and folders').waitFor();

    await screen.getByRole('button', 'photos').tap();
    await screen.getByRole('button', 'beach.txt').waitFor();

    await expect(screen.getByRole('button', 'Grid view')).toHaveAttribute('aria-pressed', 'true');
    await expect(screen.getByRole('list', 'Files and folders').getByRole('listitem')).toHaveCount(1);
  });

  test('keeps grid view after the page reloads', async ({ app, screen, bucketId, folder }) => {
    await folder.put('notes.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'Grid view').tap();
    await screen.getByRole('list', 'Files and folders').waitFor();

    await app.open(browsePath(bucketId, folder.prefix));

    await expect(screen.getByRole('button', 'Grid view')).toHaveAttribute('aria-pressed', 'true');
    await expect(screen.getByRole('list', 'Files and folders')).toBeVisible();
  });

  test('opens the preview pane from a tile', async ({ app, screen, bucketId, folder }) => {
    await folder.put('notes.txt', 'hello from the grid');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'Grid view').tap();

    await screen.getByRole('list', 'Files and folders').getByRole('button', 'notes.txt').tap();

    const pane = screen.getByRole('complementary', 'File details');
    await expect(pane.getByText('hello from the grid')).toBeVisible();
  });

  test('selects tiles for bulk actions', async ({ app, screen, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.put('b.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'Grid view').tap();
    await screen.getByRole('list', 'Files and folders').waitFor();

    await screen.getByRole('checkbox', 'Select a.txt').tap();
    await screen.getByRole('checkbox', 'Select b.txt').tap();

    await expect(screen.getByText('2 selected')).toBeVisible();
    await expect(screen.getByRole('button', 'Move')).toBeEnabled();
  });

  test('sorts tiles from the sort menu', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('small.txt', 'x');
    await folder.put('large.txt', 'x'.repeat(4000));
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', 'Grid view').tap();
    await screen.getByRole('list', 'Files and folders').waitFor();

    await screen.getByRole('button', 'Sort').tap();
    await screen.getByRole('menuitem', 'Size').tap();
    await screen.getByRole('button', 'Sort: Size').tap();
    await screen.getByRole('menuitem', 'Descending').tap();

    await expect(screen.getByRole('button', 'Sort: Size')).toBeVisible();
    await expect(browser.locator('ul[aria-label="Files and folders"] > li')).toHaveText([/large/, /small/]);
  });
});
