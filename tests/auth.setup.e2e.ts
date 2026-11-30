import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';

test.setup('sign in as the owner', { sessions: ['owner'] }, async ({ app, screen, session, browser }) => {
  const owner = credentials.user('owner');
  await app.open('/auth/login');
  await screen.getByPlaceholder('Enter your username').fill(owner.username);
  await screen.getByPlaceholder('••••••••').fill(owner.password);
  await screen.getByRole('button', 'Sign In').tap();
  await expect(browser).toHaveURL('/');
  // A first sign-in shows the release notes; dismissing them is remembered.
  await screen.getByRole('button', 'Got it').tap();
  await expect(screen.getByRole('dialog')).toHaveCount(0);
  await session.save('owner');
});
