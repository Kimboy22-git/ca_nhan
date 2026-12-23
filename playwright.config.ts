import { defineConfig, devices } from '@playwright/test'

/**
 * Chạy trên bản build thật, phục vụ dưới base path "/personal-universe/" giống GitHub Pages.
 * Lần đầu ở máy bạn: npx playwright install chromium webkit
 * Safari: SAFARI=1 npm run test:e2e
 */
const executablePath = process.env.CHROMIUM_PATH
const launch = executablePath ? { launchOptions: { executablePath } } : {}
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 45_000,
  use: { baseURL: 'http://localhost:4173/personal-universe/', locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', contextOptions: { reducedMotion: 'reduce' } },
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173/personal-universe/', env: { BASE_PATH: '/personal-universe' }, reuseExistingServer: true, timeout: 120_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...launch } },
    { name: 'mobile', testMatch: /layout|routes/, use: { ...devices['Pixel 7'], ...launch } },
    ...(process.env.SAFARI ? [{ name: 'safari', use: { ...devices['Desktop Safari'] } }, { name: 'iphone', testMatch: /layout|routes/, use: { ...devices['iPhone 15'] } }] : []),
  ],
})
