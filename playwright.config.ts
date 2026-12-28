import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 60000,
  expect: { timeout: 15000 },
  use: {
    baseURL: 'http://127.0.0.1:4174',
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
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --port 4174 --host 127.0.0.1 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4174'
  }
})
