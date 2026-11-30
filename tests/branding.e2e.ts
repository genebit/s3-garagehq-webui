import { mkdirSync, openSync, closeSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, test as base } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';

// These tests write to the server's UI override folder, so they need the
// server on this machine: set E2E_UI_OVERRIDE_PATH to its UI_OVERRIDE_PATH.
const DIR = process.env.E2E_UI_OVERRIDE_PATH;
const LOCK = DIR ? join(dirname(DIR), '.e2e-branding.lock') : '';

/** Writes files into the override folder for one test, then empties it. The
 * folder is shared by every browser target, so a lock file keeps these
 * tests from running at the same time. */
const test = base.extend<{ overrides: (files: Record<string, string>) => void }>({
  // e2e requires a destructured first parameter, even when it is empty.
  // eslint-disable-next-line no-empty-pattern
  overrides: async ({}, provide) => {
    const deadline = Date.now() + 120_000;
    for (;;) {
      try {
        closeSync(openSync(LOCK, 'wx'));
        break;
      } catch {
        if (Date.now() > deadline) throw new Error(`branding lock ${LOCK} is stuck`);
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    mkdirSync(DIR!, { recursive: true });
    const clear = () => {
      for (const f of readdirSync(DIR!)) rmSync(join(DIR!, f), { recursive: true, force: true });
    };
    clear();
    try {
      await provide((files) => {
        for (const [name, content] of Object.entries(files)) writeFileSync(join(DIR!, name), content);
      });
    } finally {
      clear();
      unlinkSync(LOCK);
    }
  },
});

const SEAL = `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><circle cx="40" cy="40" r="38" fill="#d4af37"/></svg>`;

const BRANDING = {
  title: 'Build Server',
  organization: 'Ateneo de Naga University',
  description: 'Internal application hosting and deployment for university systems.',
  logo: 'seal.svg',
  panelColor: '#14205a',
  panelNote: 'Accounts are issued by the MIS office.',
  signInSubtitle: 'Use your ADNU account to reach the build server.',
  notice: 'Self-registration is disabled. Contact the MIS office to have an account created for you.',
  footer: 'Ateneo de Naga University · Build Server',
  accent: '#2b3a8c',
};

describe('sign-in branding', { skip: DIR ? undefined : 'set E2E_UI_OVERRIDE_PATH to run' }, () => {
  test('keeps the default card without a branding file', async ({ app, browser, overrides }) => {
    overrides({});

    await app.open('/auth/login');

    await expect(browser.locator('[data-login-layout="card"]')).toBeVisible();
    await expect(browser.locator('[data-login-brand-panel]')).toHaveCount(0);
  });

  test('shows the brand panel from branding.json', async ({ app, screen, browser, overrides }) => {
    overrides({ 'branding.json': JSON.stringify(BRANDING), 'seal.svg': SEAL });

    await app.open('/auth/login');

    await expect(browser.locator('[data-login-layout="split"]')).toBeVisible();
    await expect(screen.getByRole('heading', 'Build Server')).toBeVisible();
    await expect(screen.getByText('Ateneo de Naga University', { visible: true })).toBeVisible();
    await expect(screen.getByText(BRANDING.description)).toBeVisible();
    await expect(screen.getByText(BRANDING.signInSubtitle)).toBeVisible();
    await expect(screen.getByText(BRANDING.notice)).toBeVisible();
    await expect(screen.getByText(BRANDING.footer)).toBeVisible();
    await expect(screen.getByText(BRANDING.panelNote)).toBeVisible();
    await expect(browser).toHaveTitle('Build Server');
    expect(await browser.evaluate(() => (document.querySelector('[data-login-logo]') as HTMLImageElement)?.naturalWidth)).toBe(80);
  });

  test('colors the sign-in button with the accent', async ({ app, screen, browser, overrides }) => {
    overrides({ 'branding.json': JSON.stringify({ accent: '#2b3a8c' }) });

    await app.open('/auth/login');
    await screen.getByRole('button', 'Sign In').waitFor();

    const background = await browser.evaluate(() => {
      const button = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Sign In')!;
      return getComputedStyle(button).backgroundColor + ' ' + getComputedStyle(button).backgroundImage;
    });
    expect(background).toContain('43, 58, 140');
  });

  test('loads custom.css and custom.js', async ({ app, screen, browser, overrides }) => {
    overrides({
      'custom.css': '[data-login-heading] { letter-spacing: 7px; }',
      'custom.js': 'window.__garageCustom = "loaded";',
    });

    await app.open('/auth/login');
    await screen.getByRole('button', 'Sign In').waitFor();

    const applied = await browser.evaluate(() => ({
      spacing: getComputedStyle(document.querySelector('[data-login-heading]')!).letterSpacing,
      script: (window as unknown as { __garageCustom?: string }).__garageCustom,
    }));
    expect(applied).toEqual({ spacing: '7px', script: 'loaded' });
  });

  test('serves a replacement for a built-in file', async ({ request, app, overrides }) => {
    overrides({ 'site.webmanifest': '{"name":"Build Server"}' });

    const res = await request.get(`${app.baseUrl}/site.webmanifest`);

    expect(await res.text()).toBe('{"name":"Build Server"}');
  });

  test('never serves files outside the folder or dotfiles', async ({ request, app, overrides }) => {
    overrides({ '.secret': 'nope' });

    const dot = await request.get(`${app.baseUrl}/.secret`);
    const escape = await request.get(`${app.baseUrl}/..%2f.e2e-branding.lock`);

    expect(await dot.text()).not.toContain('nope');
    expect(dot.headers['content-type']).toContain('text/html'); // the app, not the file
    expect(escape.headers['content-type']).toContain('text/html');
  });

  test('falls back to the default look when branding.json is broken', async ({ app, browser, overrides }) => {
    overrides({ 'branding.json': '{"title": ' });

    await app.open('/auth/login');

    await expect(browser.locator('[data-login-layout="card"]')).toBeVisible();
  });

  test('signs in from the branded page', async ({ app, screen, browser, overrides }) => {
    overrides({ 'branding.json': JSON.stringify(BRANDING), 'seal.svg': SEAL });
    const owner = credentials.user('owner');
    await app.open('/auth/login');
    await screen.getByRole('heading', 'Build Server').waitFor();

    await screen.getByPlaceholder('Enter your username').fill(owner.username);
    await screen.getByPlaceholder('••••••••').fill(owner.password);
    await screen.getByRole('button', 'Sign In').tap();

    await expect(browser).toHaveURL('/');
  });
});
