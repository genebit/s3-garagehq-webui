// Shared fixtures for the object-browser tests: an API client that reuses the
// signed-in browser session, and a per-test folder seeded with files that is
// removed again after the test.
import { test as base } from '@e2e-dev/web';
import { expect } from 'e2e';

export const BUCKET = process.env.E2E_BUCKET ?? 'e2e';

export type Api = {
  get: (path: string) => Promise<{ status: number; json: <T>() => Promise<T>; body: () => Promise<Buffer> }>;
  put: (path: string, body: string, contentType?: string) => Promise<void>;
  post: (path: string, json: unknown) => Promise<{ status: number; json: <T>() => Promise<T> }>;
  del: (path: string) => Promise<void>;
};

export type Folder = {
  /** The folder's key, ending in "/", e.g. "t-169.../". */
  prefix: string;
  /** Uploads a text file at `name` (relative to the folder). */
  put: (name: string, content?: string, contentType?: string) => Promise<void>;
  /** Creates an empty sub-folder `name` (relative to the folder). */
  mkdir: (name: string) => Promise<void>;
};

/** Percent-encodes each segment of an object key. */
export const encodeKey = (key: string) =>
  key.split('/').map(encodeURIComponent).join('/');

export const test = base.extend<{ api: Api; bucketId: string; folder: Folder }>({
  api: async ({ app, browser, request }, provide) => {
    const cookies = await browser.cookies(`${app.baseUrl}/api/auth/status`);
    if (cookies.length === 0) throw new Error('not signed in: declare the owner session');
    const headers = { cookie: cookies.map((c) => `${c.name}=${c.value}`).join('; ') };
    const url = (path: string) => `${app.baseUrl}/api${path}`;

    await provide({
      get: (path) => request.get(url(path), { headers }),
      put: async (path, body, contentType = 'text/plain') => {
        const res = await request.put(url(path), { body, headers: { ...headers, 'content-type': contentType } });
        expect(res.status, `PUT ${path}`).toBe(200);
      },
      post: (path, json) => request.post(url(path), { json, headers }),
      del: async (path) => {
        await request.delete(url(path), { headers });
      },
    });
  },

  bucketId: async ({ api }, provide) => {
    const res = await api.get('/buckets');
    expect(res.status).toBe(200);
    const buckets = await res.json<{ id: string; globalAliases: string[] }[]>();
    const bucket = buckets.find((b) => b.globalAliases.includes(BUCKET));
    if (!bucket) throw new Error(`bucket "${BUCKET}" not found`);
    await provide(bucket.id);
  },

  folder: async ({ api }, provide) => {
    const prefix = `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}/`;
    await api.put(`/browse/${BUCKET}/${encodeKey(prefix)}`, '');
    await provide({
      prefix,
      put: (name, content = `content of ${name}`, contentType) =>
        api.put(`/browse/${BUCKET}/${encodeKey(prefix + name)}`, content, contentType),
      mkdir: (name) =>
        api.put(`/browse/${BUCKET}/${encodeKey(prefix + name.replace(/\/?$/, '/'))}`, ''),
    });
    await api.del(`/browse/${BUCKET}/${encodeKey(prefix)}?recursive=true&permanent=true`);
    // Whatever the test deleted is in the recycle bin; remove it for good.
    const bin = await api.get('/trash');
    const { items } = await bin.json<{ items: { id: string; bucket: string; key: string }[] }>();
    for (const item of items) {
      if (item.bucket === BUCKET && item.key.startsWith(prefix)) {
        await api.del(`/trash/${BUCKET}/${item.id}`);
      }
    }
  },
});

/** App path of the Browse tab opened on `prefix`. */
export const browsePath = (bucketId: string, prefix = '') =>
  `/buckets/${bucketId}?tab=browse&prefix=${encodeURIComponent(prefix)}`;
