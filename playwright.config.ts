import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4329';

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL: url,
    channel: 'msedge',
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: 'npx astro build --outDir dist-test && npx astro preview --outDir dist-test --port 4329',
    env: { CONTENT_DIR: './tests/fixtures/content' },
    url,
    // A server already on this port could be serving the real entries.
    reuseExistingServer: false,
  },
});
