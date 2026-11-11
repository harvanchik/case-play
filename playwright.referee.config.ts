import { defineConfig } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import config from './playwright.config';
const port = 5188;
mkdirSync('tmp', { recursive: true });
process.env.REFEREE_BROWSER_DATABASE_URL = 'file:tmp/referee-browser.db';
process.env.REFEREE_BROWSER_SESSION_SECRET = 'referee-browser-test-session-secret-not-for-production';
export default defineConfig({
 ...config,
 testMatch: '**/referee-announcement.spec.ts',
 use: { ...config.use, baseURL: `http://127.0.0.1:${port}` },
 webServer: {
  ...config.webServer,
  command: `node node_modules/tsx/dist/cli.mjs scripts/migrate.ts && node node_modules/vite/bin/vite.js dev --host 127.0.0.1 --port ${port} --strictPort`,
  url: `http://127.0.0.1:${port}/tools/referee-announcement`,
  reuseExistingServer: false,
  env: { TURSO_DATABASE_URL: 'file:tmp/referee-browser.db', PLAY_BUILDER_VIDEO_EXPORT_ENABLED: 'false', ACCOUNT_SESSION_SECRET: 'referee-browser-test-session-secret-not-for-production' }
 }
});
