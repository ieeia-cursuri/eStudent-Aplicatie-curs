import { defineConfig, devices } from '@playwright/test'

// Configurarea testelor end-to-end (capitolul 14).
export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts',
  globalTeardown: './global-teardown.ts',
  // testele folosesc aceeasi baza de date (scenariul adauga un student, apoi ii da o nota):
  // ruleaza pe rand, intr-un singur proces
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.E2E_URL ?? `http://localhost:${process.env.E2E_PORT ?? 8089}`,
    locale: 'ro-RO',
    // la un test cazut: captura de ecran si "urma" (trace), pentru npx playwright show-trace
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    // intai autentificarea, o data pentru fiecare rol (tests/autentificare.setup.ts)
    { name: 'setup', testMatch: /.*\.setup\.ts/, use: { channel: process.env.E2E_BROWSER || undefined } },
    {
      name: 'chromium',
      dependencies: ['setup'],
      // E2E_BROWSER=msedge (Edge, instalat pe Windows) sau chrome: browserul de pe calculator,
      // fara descarcarea Chromium-ului Playwright (npx playwright install chromium)
      use: { ...devices['Desktop Chrome'], channel: process.env.E2E_BROWSER || undefined },
    },
  ],
})
