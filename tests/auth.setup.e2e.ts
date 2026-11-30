import { test } from '@e2e-dev/web';
import { credentials, expect } from 'e2e';

test.setup('sign in as the owner', { sessions: ['owner'] }, async ({ app, screen, session, browser }) => {
  const owner = credentials.user('owner');
  await app.open('/auth/login');
  await screen.getByPlaceholder('Enter your username').fill(owner.username);
  await screen.getByPlaceholder('••••••••').fill(owner.password);
  await screen.getByRole('button', 'Sign In').tap();
  await expect(browser).toHaveURL('/');
  await session.save('owner');
});
