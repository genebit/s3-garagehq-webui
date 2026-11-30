import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { browsePath, test } from './support/fixtures';

describe('object browser', { session: 'owner' }, () => {
  test('lists the files and folders in a folder', async ({ app, screen, bucketId, folder }) => {
    await folder.put('readme.txt');
    await folder.mkdir('photos');

    await app.open(browsePath(bucketId, folder.prefix));

    await expect(screen.getByRole('row').filter({ hasText: 'readme' })).toBeVisible();
    await expect(screen.getByRole('row').filter({ hasText: 'photos' })).toBeVisible();
  });
});
