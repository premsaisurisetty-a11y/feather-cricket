import { defineConfig } from 'vitest/config'

const proxy = { '/online': { target: process.env.FEATHER_PROXY_TARGET ?? 'http://127.0.0.1:3014', ws: true } }

export default defineConfig({
  base: './',
  server: { proxy },
  preview: { proxy },
  test: { include: ['tests/{unit,integration}/**/*.test.ts'] }
})
