import { describe } from '@e2e-dev/web';
import { expect } from 'e2e';
import { browsePath, test } from './support/fixtures';

const suffix = () => Math.random().toString(36).slice(2, 7);

/** Two admin accounts named sort-a-… and sort-b-…, removed after the test. */
const usersTest = test.extend<{ users: string[] }>({
  users: async ({ api }, provide) => {
    const tag = suffix();
    const names = [`sort-b-${tag}`, `sort-a-${tag}`];
    const ids: string[] = [];
    for (const username of names) {
      const res = await api.post('/users', { username, password: 'sort-test-pw', role: 'admin' });
      expect(res.status, `create ${username}`).toBe(200);
      ids.push((await res.json<{ id: string }>()).id);
    }
    await provide(names);
    for (const id of ids) await api.del(`/users/${id}`);
  },
});

/** Two empty buckets named sort-x-… and sort-y-…, deleted after the test. */
const bucketsTest = test.extend<{ buckets: string[] }>({
  buckets: async ({ api }, provide) => {
    const tag = suffix();
    const names = [`sort-y-${tag}`, `sort-x-${tag}`];
    const ids: string[] = [];
    for (const globalAlias of names) {
      const res = await api.post('/v2/CreateBucket', { globalAlias });
      expect(res.status, `create ${globalAlias}`).toBe(200);
      ids.push((await res.json<{ id: string }>()).id);
    }
    await provide(names);
    for (const id of ids) await api.post(`/v2/DeleteBucket?id=${id}`, {});
  },
});

describe('table sorting', { session: 'owner' }, () => {
  test('sorts files by name with folders kept first', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('b.txt');
    await folder.put('c.txt');
    await folder.put('a.txt');
    await folder.mkdir('zeta');
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', /^c ?\.txt$/).waitFor();

    await screen.getByRole('columnheader', 'Name').getByRole('button').tap();

    await expect(screen.getByRole('columnheader', 'Name')).toHaveAttribute('aria-sort', 'ascending');
    await expect(browser.locator('tbody tr')).toHaveText([/zeta/, /a ?\.txt/, /b ?\.txt/, /c ?\.txt/]);
  });

  test('reverses the order when the sorted column is clicked again', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('b.txt');
    await folder.put('a.txt');
    await folder.put('c.txt');
    await app.open(browsePath(bucketId, folder.prefix));
    const name = screen.getByRole('columnheader', 'Name');
    await name.getByRole('button').tap();
    await expect(name).toHaveAttribute('aria-sort', 'ascending');

    await name.getByRole('button').tap();

    await expect(name).toHaveAttribute('aria-sort', 'descending');
    await expect(browser.locator('tbody tr')).toHaveText([/c ?\.txt/, /b ?\.txt/, /a ?\.txt/]);
  });

  test('sorts files by size', async ({ app, screen, browser, bucketId, folder }) => {
    await folder.put('large.txt', 'x'.repeat(3000));
    await folder.put('small.txt', 'x');
    await folder.put('medium.txt', 'x'.repeat(200));
    await app.open(browsePath(bucketId, folder.prefix));
    await screen.getByRole('button', /^small ?\.txt$/).waitFor();

    await screen.getByRole('columnheader', 'Size').getByRole('button').tap();

    await expect(screen.getByRole('columnheader', 'Size')).toHaveAttribute('aria-sort', 'ascending');
    await expect(screen.getByRole('columnheader', 'Name')).toHaveAttribute('aria-sort', 'none');
    await expect(browser.locator('tbody tr')).toHaveText([/small/, /medium/, /large/]);
  });

  usersTest('sorts users by username', async ({ app, screen, browser, users }) => {
    await app.open('/users');
    await screen.getByText(users[0]).waitFor();

    await screen.getByRole('columnheader', 'Username').getByRole('button').tap();

    await expect(screen.getByRole('columnheader', 'Username')).toHaveAttribute('aria-sort', 'ascending');
    await expect(browser.locator('tbody tr')).toContainText([users[1], users[0]]);
  });

  bucketsTest('sorts buckets by name in descending order', async ({ app, screen, browser, buckets }) => {
    await app.open('/buckets');
    await screen.getByRole('radio', 'List view').or(screen.getByRole('button', 'List view')).tap();
    const name = screen.getByRole('columnheader', 'Name');
    await expect(name).toHaveAttribute('aria-sort', 'ascending');

    await name.getByRole('button').tap();

    await expect(name).toHaveAttribute('aria-sort', 'descending');
    await expect(browser.locator('tbody tr')).toContainText([buckets[0], buckets[1], 'e2e']);
  });
});
