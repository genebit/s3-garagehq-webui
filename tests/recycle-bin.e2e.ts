import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { BUCKET, browsePath, encodeKey, test } from './support/fixtures';

type Listing = { prefixes: string[]; objects: { objectKey: string }[] };
type Bin = { items: { id: string; bucket: string; key: string; expiresAt: string }[] };

/** A throwaway bucket with a read/write key and one deleted file in its
 * recycle bin, removed after the test. Emptying a bin is tested here so it
 * can't remove items other tests are using. */
const scratchTest = test.extend<{ scratch: string }>({
  scratch: async ({ api }, provide) => {
    const alias = `bin-${Math.random().toString(36).slice(2, 8)}`;
    const bucket = await (await api.post('/v2/CreateBucket', { globalAlias: alias })).json<{ id: string }>();
    const key = await (await api.post('/v2/CreateKey', { name: alias })).json<{ accessKeyId: string }>();
    await api.post('/v2/AllowBucketKey', {
      bucketId: bucket.id,
      accessKeyId: key.accessKeyId,
      permissions: { read: true, write: true, owner: true },
    });
    await api.put(`/browse/${alias}/scratch.txt`, 'scratch');
    await api.del(`/browse/${alias}/scratch.txt`);
    await provide(alias);
    await api.del(`/trash/${alias}`);
    await api.post(`/v2/DeleteBucket?id=${bucket.id}`, {});
    await api.post(`/v2/DeleteKey?id=${key.accessKeyId}`, {});
  },
});

/** A developer account assigned to the e2e bucket, removed after the test. */
const developerTest = test.extend<{ developer: { username: string; password: string } }>({
  developer: async ({ api, bucketId }, provide) => {
    const username = `dev-${Math.random().toString(36).slice(2, 8)}`;
    const password = 'developer-pw';
    const res = await api.post('/users', { username, password, role: 'developer', buckets: [bucketId] });
    expect(res.status).toBe(200);
    const { id } = await res.json<{ id: string }>();
    await provide({ username, password });
    await api.del(`/users/${id}`);
  },
});

describe('recycle bin', { session: 'owner' }, () => {
  test('moves a deleted file to the recycle bin', async ({ app, screen, bucketId, folder }) => {
    await folder.put('a.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('row').filter({ hasText: 'a' }).getByRole('button', 'More actions').tap();
    await screen.getByRole('menuitem', 'Delete').tap();

    await screen.getByRole('dialog').getByRole('button', 'Delete').tap();
    await screen.getByText('Moved "a.txt" to the recycle bin').waitFor();
    await app.open('/recycle-bin');

    const row = screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix });
    await expect(row).toBeVisible();
    await expect(row).toContainText(`${BUCKET}/${folder.prefix}`);
    await expect(row).toContainText('by owner');
  });

  test('says deleted items go to the recycle bin before deleting', async ({ app, screen, bucketId, folder }) => {
    await folder.put('a.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select a.txt').tap();

    await screen.getByRole('button', 'Delete').tap();

    await expect(screen.getByRole('dialog')).toContainText('will be moved to the recycle bin');
    await expect(screen.getByRole('dialog')).toContainText('30 days');
  });

  test('restores a deleted file to its folder', async ({ app, screen, api, folder }) => {
    await folder.put('a.txt', 'keep me');
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}`);
    await app.open('/recycle-bin');

    await screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix }).getByRole('button', 'Restore').tap();
    await screen.getByText(`Restored "a.txt" to ${BUCKET}/${folder.prefix}`).waitFor();

    await expect(screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix })).toHaveCount(0);
    const res = await api.get(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}?view=1`);
    expect(await res.body().then((b) => b.toString())).toBe('keep me');
  });

  test('restores a deleted folder with everything in it', async ({ app, screen, api, folder }) => {
    await folder.put('docs/one.txt');
    await folder.put('docs/sub/two.txt');
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'docs/')}`);
    await app.open('/recycle-bin');
    await expect(screen.getByRole('row', 'docs').filter({ hasText: folder.prefix })).toContainText('2 files');

    await screen.getByRole('row', 'docs').filter({ hasText: folder.prefix }).getByRole('button', 'Restore').tap();
    await screen.getByText(/^Restored "docs"/).waitFor();

    const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix + 'docs/sub/')}`);
    expect((await res.json<Listing>()).objects.map((o) => o.objectKey)).toEqual(['two.txt']);
  });

  test('undoes a delete from the toast', async ({ app, screen, bucketId, folder }) => {
    await folder.put('a.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select a.txt').tap();
    await screen.getByRole('button', 'Delete').tap();
    await screen.getByRole('dialog').getByRole('button', 'Delete').tap();
    await screen.getByText('Moved "a.txt" to the recycle bin').waitFor();

    await screen.getByRole('button', 'Undo').tap();

    await expect(screen.getByRole('button', 'a.txt')).toBeVisible();
  });

  test('refuses to restore over a file that took its place', async ({ app, screen, api, folder }) => {
    await folder.put('a.txt', 'old');
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}`);
    await folder.put('a.txt', 'new');
    await app.open('/recycle-bin');

    await screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix }).getByRole('button', 'Restore').tap();

    await expect(screen.getByText(`Couldn't restore "a.txt"`)).toBeVisible();
    await expect(screen.getByText(/can't be restored because .*a\.txt already exists/)).toBeVisible();
    await expect(screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix })).toBeVisible();
    const res = await api.get(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}?view=1`);
    expect(await res.body().then((b) => b.toString())).toBe('new');
  });

  test('deletes an item permanently', async ({ app, screen, api, folder }) => {
    await folder.put('a.txt');
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}`);
    await app.open('/recycle-bin');

    await screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix }).getByRole('button', 'Delete a.txt permanently').tap();
    await screen.getByRole('dialog').getByRole('button', 'Delete permanently').tap();
    await screen.getByText('Permanently deleted "a.txt"').waitFor();

    await expect(screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix })).toHaveCount(0);
    const bin = await (await api.get('/trash')).json<Bin>();
    expect(bin.items.filter((i) => i.key.startsWith(folder.prefix))).toEqual([]);
  });

  test('shows when each item will be deleted permanently', async ({ app, screen, api, folder }) => {
    await folder.put('a.txt');
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}`);

    await app.open('/recycle-bin');

    await expect(screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix })).toContainText('in a month');
    await expect(screen.getByText(/stay here for 30 days/)).toBeVisible();
  });

  test('hides the recycle bin from the file browser', async ({ app, screen, browser, api, bucketId, folder }) => {
    await folder.put('a.txt');
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}`);

    await app.open(browsePath(bucketId, ''));
    await screen.getByRole('button', folder.prefix.slice(0, -1)).waitFor();

    await expect(browser.locator('tbody tr').filter({ hasText: '.trash' })).toHaveCount(0);
  });

  scratchTest('empties the recycle bin of one bucket', async ({ app, screen, api, scratch }) => {
    await app.open('/recycle-bin');
    await screen.getByRole('row', 'scratch.txt').filter({ hasText: scratch }).waitFor();
    await screen.getByLabel('Bucket').selectOption(scratch);

    await screen.getByRole('button', 'Empty recycle bin').tap();
    await screen.getByRole('dialog').getByRole('button', 'Empty recycle bin').tap();
    await screen.getByText('Recycle bin emptied').waitFor();

    await expect(screen.getByRole('row', 'scratch.txt').filter({ hasText: scratch })).toHaveCount(0);
    const bin = await (await api.get('/trash')).json<Bin>();
    expect(bin.items.filter((i) => i.bucket === scratch)).toEqual([]);
  });

  developerTest('lets a developer open the recycle bin of their buckets', async ({ app, screen, browser, api, folder, developer }) => {
    await folder.put('a.txt');
    await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + 'a.txt')}`);
    await app.clearState();
    await app.open('/auth/login');
    await screen.getByPlaceholder('Enter your username').fill(developer.username);
    await screen.getByPlaceholder('••••••••').fill(developer.password);
    await screen.getByRole('button', 'Sign In').tap();
    await screen.getByRole('button', 'Got it').tap(); // first sign-in release notes

    await screen.getByRole('link', 'Recycle Bin').tap();

    await expect(browser).toHaveURL('/recycle-bin');
    await expect(screen.getByRole('row', 'a.txt').filter({ hasText: folder.prefix })).toBeVisible();
  });

  describe('bulk actions', () => {
    /** Puts files in the test folder and moves them to the recycle bin. */
    const trash = async (api: Parameters<Parameters<typeof test>[1]>[0]['api'], folder: { prefix: string; put: (n: string, c?: string) => Promise<void> }, names: string[]) => {
      for (const name of names) {
        await folder.put(name, `content of ${name}`);
        await api.del(`/browse/${BUCKET}/${encodeKey(folder.prefix + name)}`);
      }
    };

    test('selects every shown item with select all', async ({ app, screen, api, folder }) => {
      await trash(api, folder, ['a.txt', 'b.txt', 'c.txt']);
      await app.open('/recycle-bin');
      await screen.getByLabel('Search deleted items').fill(folder.prefix);
      await expect(screen.getByRole('row').filter({ hasText: folder.prefix })).toHaveCount(3);

      await screen.getByRole('checkbox', 'Select all').tap();

      await expect(screen.getByText('3 selected')).toBeVisible();
    });

    test('selects a range with shift-click', async ({ app, screen, api, folder }) => {
      await trash(api, folder, ['a.txt', 'b.txt', 'c.txt', 'd.txt']);
      await app.open('/recycle-bin');
      await screen.getByLabel('Search deleted items').fill(folder.prefix);
      await screen.getByRole('columnheader', 'Name').getByRole('button').tap();
      await screen.getByRole('checkbox', 'Select a.txt').tap();

      await screen.getByRole('checkbox', 'Select c.txt').tap({ modifiers: ['Shift'] });

      await expect(screen.getByText('3 selected')).toBeVisible();
      await expect(screen.getByRole('checkbox', 'Select d.txt')).not.toBeChecked();
    });

    test('restores the selected items', async ({ app, screen, api, folder }) => {
      await trash(api, folder, ['a.txt', 'b.txt']);
      await app.open('/recycle-bin');
      await screen.getByLabel('Search deleted items').fill(folder.prefix);
      await screen.getByRole('checkbox', 'Select all').tap();

      await screen.getByRole('toolbar', 'Selected items').getByRole('button', 'Restore').tap();

      await expect(screen.getByText('Restored 2 items')).toBeVisible();
      await expect(screen.getByRole('row').filter({ hasText: folder.prefix })).toHaveCount(0);
      const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix)}`);
      expect((await res.json<Listing>()).objects.map((o) => o.objectKey)).toEqual(['a.txt', 'b.txt']);
    });

    test('deletes the selected items permanently', async ({ app, screen, api, folder }) => {
      await trash(api, folder, ['a.txt', 'b.txt']);
      await app.open('/recycle-bin');
      await screen.getByLabel('Search deleted items').fill(folder.prefix);
      await screen.getByRole('checkbox', 'Select all').tap();

      await screen.getByRole('toolbar', 'Selected items').getByRole('button', 'Delete permanently').tap();
      await screen.getByRole('dialog').getByRole('button', 'Delete permanently').tap();

      await expect(screen.getByText('Permanently deleted 2 items')).toBeVisible();
      const bin = await (await api.get('/trash')).json<Bin>();
      expect(bin.items.filter((i) => i.key.startsWith(folder.prefix))).toEqual([]);
    });

    test('restores what it can and names what it could not', async ({ app, screen, api, folder }) => {
      await trash(api, folder, ['a.txt', 'b.txt']);
      await folder.put('b.txt', 'new b'); // now blocks restoring the deleted b.txt
      await app.open('/recycle-bin');
      await screen.getByLabel('Search deleted items').fill(folder.prefix);
      await screen.getByRole('checkbox', 'Select all').tap();

      await screen.getByRole('toolbar', 'Selected items').getByRole('button', 'Restore').tap();

      await expect(screen.getByText("Restored 1 item, but 1 item couldn't be restored")).toBeVisible();
      await expect(screen.getByText(/b\.txt already exists/)).toBeVisible();
      await expect(screen.getByText('1 selected')).toBeVisible();
      await expect(screen.getByRole('row', 'b.txt').filter({ hasText: folder.prefix })).toBeVisible();
    });
  });
});
