import { defineConfig } from '@playwright/test'
import { CONSENT_STORAGE_KEY, returningVisitor } from './tests/consent'

// Another address (PLAYWRIGHT_BASE_URL) tests a server that is already running, such as a finished build.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5173'

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: 90000,
  use: {
    baseURL,
    channel: 'chrome',
    headless: true,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    // Tests run as a visitor who has accepted the optional content, so the cookie banner is out of the way; tests/legal.spec.ts starts without a choice.
    storageState: { cookies: [], origins: [{ origin: new URL(baseURL).origin, localStorage: [{ name: CONSENT_STORAGE_KEY, value: JSON.stringify(returningVisitor) }] }] },
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL ? undefined : {
    command: 'npm run dev -- --host 127.0.0.1 --open false',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
  },
})
