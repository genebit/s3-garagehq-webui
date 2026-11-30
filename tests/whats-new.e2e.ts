import { readFileSync } from 'node:fs';
import { describe, test } from '@e2e-dev/web';
import { expect } from 'e2e';

const VERSION: string = JSON.parse(readFileSync('package.json', 'utf8')).version;
const STORAGE_KEY = 'garage-webui:last-seen-version';

const setLastSeen = (value: { key: string; version: string }) =>
  localStorage.setItem(value.key, value.version);

describe("what's new", { session: 'owner' }, () => {
  test('shows the release notes after an update', async ({ app, screen, browser }) => {
    await app.open('/');
    await browser.evaluate(setLastSeen, { key: STORAGE_KEY, version: '1.1.0' });

    await app.open('/');

    const dialog = screen.getByRole('dialog');
    await expect(dialog.getByRole('heading', `What's new in version ${VERSION}`)).toBeVisible();
    await expect(dialog).toContainText('updated from version 1.1.0');
    await expect(dialog.getByRole('region', `Version ${VERSION}`)).toBeVisible();
    await expect(dialog.getByRole('region', 'Version 1.1.0')).toHaveCount(0);
  });

  test('lists every release since the last version seen', async ({ app, screen, browser }) => {
    await app.open('/');
    await browser.evaluate(setLastSeen, { key: STORAGE_KEY, version: '1.0.0' });

    await app.open('/');

    const dialog = screen.getByRole('dialog');
    await expect(dialog.getByRole('region', `Version ${VERSION}`)).toBeVisible();
    await expect(dialog.getByRole('region', 'Version 1.1.0')).toBeVisible();
  });

  test('does not show the notes again once dismissed', async ({ app, screen, browser }) => {
    await app.open('/');
    await browser.evaluate(setLastSeen, { key: STORAGE_KEY, version: '1.1.0' });
    await app.open('/');
    await screen.getByRole('button', 'Got it').tap();

    await app.open('/');
    await screen.getByRole('heading', 'Dashboard').waitFor();

    await expect(screen.getByRole('dialog')).toHaveCount(0);
  });

  test('opens the changelog from the sidebar', async ({ app, screen }) => {
    await app.open('/');

    await screen.getByRole('button', `What's new · v${VERSION}`).tap();

    const dialog = screen.getByRole('dialog');
    await expect(dialog.getByRole('heading', "What's new")).toBeVisible();
    await expect(dialog.getByRole('region', `Version ${VERSION}`)).toContainText('Current');
    await expect(dialog.getByRole('region', 'Version 1.1.0')).toBeVisible();
  });
});
