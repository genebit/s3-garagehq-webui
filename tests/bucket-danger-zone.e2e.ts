import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { test } from './support/fixtures';

/** An empty bucket named dz-…, deleted after the test if it still exists. */
const emptyBucketTest = test.extend<{ emptyBucket: { id: string; alias: string } }>({
  emptyBucket: async ({ api }, provide) => {
    const alias = `dz-${Math.random().toString(36).slice(2, 8)}`;
    const res = await api.post('/v2/CreateBucket', { globalAlias: alias });
    expect(res.status).toBe(200);
    const { id } = await res.json<{ id: string }>();
    await provide({ id, alias });
    await api.post(`/v2/DeleteBucket?id=${id}`, {});
  },
});

describe('bucket danger zone', { session: 'owner' }, () => {
  test('opens from the bucket sidebar', async ({ app, screen, browser, bucketId }) => {
    await app.open(`/buckets/${bucketId}`);

    await screen.getByRole('link', 'Danger Zone').tap();

    await expect(browser).toHaveURL(/tab=danger/);
    await expect(screen.getByText('Remove this bucket')).toBeVisible();
    await expect(screen.getByRole('button', 'Remove bucket')).toBeEnabled();
  });

  test('warns that a bucket with objects cannot be removed yet', async ({ app, screen, bucketId, folder }) => {
    await folder.put('keep.txt');

    await app.open(`/buckets/${bucketId}?tab=danger`);

    await expect(screen.getByText(/still holds/)).toBeVisible();
  });

  emptyBucketTest('removes an empty bucket', async ({ app, screen, browser, api, emptyBucket }) => {
    await app.open(`/buckets/${emptyBucket.id}?tab=danger`);
    await screen.getByText('This bucket is empty.', { exact: false }).waitFor();

    await screen.getByRole('button', 'Remove bucket').tap();
    await screen.getByRole('dialog').getByRole('button', 'Remove bucket').tap();

    await expect(browser).toHaveURL('/buckets');
    await expect(screen.getByText(`Removed bucket "${emptyBucket.alias}"`)).toBeVisible();
    const buckets = await (await api.get('/buckets')).json<{ id: string }[]>();
    expect(buckets.map((b) => b.id)).not.toContain(emptyBucket.id);
  });
});
