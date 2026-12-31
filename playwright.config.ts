import { defineConfig } from '@playwright/test'

const port = Number(process.env.FEATHER_E2E_PORT ?? 4174)
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: {
    baseURL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure'
  },
  projects: [
    ...[false, true].map(hasTouch => ({
      name: hasTouch ? 'touch' : 'desktop',
      use: {
        browserName: 'chromium' as const,
        launchOptions: { args: ['--enable-unsafe-swiftshader'] },
        hasTouch,
        isMobile: hasTouch,
        viewport: hasTouch ? { width: 844, height: 390 } : { width: 1366, height: 768 }
      }
    })),
    { name: 'firefox', use: { browserName: 'firefox', launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } } } },
    { name: 'webkit', use: { browserName: 'webkit' } }
  ],
  webServer: [{
    command: 'npm run start:server',
    url: 'http://127.0.0.1:3014/health',
    env: { FEATHER_ORIGINS: baseURL }
  }, {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --strictPort --bypass-lock --port ' + port,
    url: baseURL
  }]
})
