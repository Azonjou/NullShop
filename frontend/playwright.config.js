import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5193'
export default defineConfig({
  testDir: './tests',
  timeout: 20000,
  use: { baseURL, channel: process.env.PW_CHANNEL, actionTimeout: 5000 },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true } },
  ],
  globalSetup: './tests/server.js',
})
