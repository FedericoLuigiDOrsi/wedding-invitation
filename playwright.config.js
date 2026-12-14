import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 2,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    timezoneId: 'Europe/Rome',
    locale: 'it-IT',
    hasTouch: true,
    // F02: l'intro con la busta compare solo la prima volta. Tutti i test partono da un dispositivo che l'ha già vista (flag in localStorage),
    // così trovano la home subito; tests/intro.spec.js parte da un dispositivo nuovo (storageState vuoto).
    storageState: { cookies: [], origins: ['http://127.0.0.1:5173', 'http://127.0.0.1:4173'].map(origin => ({ origin, localStorage: [{ name: 'invito-intro-visto', value: '1' }] })) },
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'ios-webkit', use: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } } },
    { name: 'small-ios-webkit', use: { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } } },
    { name: 'android-chromium', use: { ...devices['Pixel 7'], viewport: { width: 412, height: 915 } } },
    { name: 'reduced-motion', use: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' } },
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, hasTouch: true } },
  ],
  webServer: [
    {
      command: 'npm run dev',
      env: { VITE_RSVP_ENDPOINT: '/__rsvp' },
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      command: 'npm run build && npm run preview',
      env: { VITE_RSVP_ENDPOINT: '' },
      url: 'http://127.0.0.1:4173',
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
});
