import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { minimalPdf } from './support/files';
import { browsePath, test } from './support/fixtures';

describe('preview pane', { session: 'owner' }, () => {
  test('shows a pdf without the embedded viewer toolbar', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('report.pdf', minimalPdf(['First page', 'Second page']), 'application/pdf');
    await app.open(browsePath(bucketId, folder.prefix));

    await screen.getByRole('button', /^report ?\.pdf$/).tap();
    await screen.getByRole('img', 'Page 2 of 2').waitFor();

    const pane = screen.getByRole('complementary', 'File details');
    await expect(pane.getByRole('document', 'report.pdf')).toBeVisible();
    await expect(pane.getByRole('img', 'Page 1 of 2')).toBeVisible();
    await expect(browser.locator('aside iframe')).toHaveCount(0);
  });

  test('keeps the file actions next to a pdf preview', async ({ app, screen, bucketId, folder }) => {
    await folder.put('report.pdf', minimalPdf(['Only page']), 'application/pdf');
    await app.open(browsePath(bucketId, folder.prefix));

    await screen.getByRole('button', /^report ?\.pdf$/).tap();
    await screen.getByRole('img', 'Page 1 of 1').waitFor();

    const pane = screen.getByRole('complementary', 'File details');
    for (const action of ['Download', 'Open in new tab', 'Share', 'Rename', 'Delete']) {
      await expect(pane.getByRole('button', action)).toBeEnabled();
    }
  });
});
