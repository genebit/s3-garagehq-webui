import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { BUCKET, browsePath, encodeKey, test } from './support/fixtures';

describe('object browser', { session: 'owner' }, () => {
  test('lists the files and folders in a folder', async ({ app, screen, bucketId, folder }) => {
    await folder.put('readme.txt');
    await folder.mkdir('photos');

    await app.open(browsePath(bucketId, folder.prefix));

    await expect(screen.getByRole('row').filter({ hasText: 'readme' })).toBeVisible();
    await expect(screen.getByRole('row').filter({ hasText: 'photos' })).toBeVisible();
  });

  test('moves the selection with the move dialog', async ({ app, screen, api, bucketId, folder }) => {
    await folder.put('a.txt');
    await folder.mkdir('photos');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('checkbox', 'Select a.txt').tap();
    await screen.getByRole('button', 'Move').tap();
    const dialog = screen.getByRole('dialog');
    await dialog.getByRole('button', folder.prefix.slice(0, -1)).waitFor();
    await dialog.getByRole('button', folder.prefix.slice(0, -1)).tap();
    await dialog.getByRole('button', 'photos').tap();

    await dialog.getByRole('button', 'Move here').tap();

    await expect(screen.getByText('Moved "a.txt" to "photos"')).toBeVisible();
    const res = await api.get(`/browse/${BUCKET}?prefix=${encodeKey(folder.prefix + 'photos/')}`);
    expect((await res.json<{ objects: { objectKey: string }[] }>()).objects.map((o) => o.objectKey)).toEqual(['a.txt']);
  });
});
