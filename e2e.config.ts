import type { E2EConfig } from 'e2e';
import { web } from '@e2e-dev/web';

// End-to-end tests run against a live web UI backed by a real Garage cluster
// with a bucket whose global alias is E2E_BUCKET (default "e2e") and an owner
// account. Point APP_URL at that instance; E2E_USER_OWNER_USERNAME and
// E2E_USER_OWNER_PASSWORD override the account.
export default {
  targets: [{
    engine: web(),
    app: {
      url: process.env.APP_URL ?? 'http://127.0.0.1:13909',
    },
  }],
  credentials: {
    owner: {
      username: 'owner',
      password: process.env.E2E_OWNER_PASSWORD ?? 'e2e-password',
    },
  },
} satisfies E2EConfig;
