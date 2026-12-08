import { defineConfig } from '@playwright/test'
import chromium from '@sparticuz/chromium'

const executablePath = process.env.PLAYWRIGHT_SYSTEM_CHROMIUM ? await chromium.executablePath() : undefined

export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: executablePath ? { executablePath, args: chromium.args } : undefined,
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4173',
  },
})
