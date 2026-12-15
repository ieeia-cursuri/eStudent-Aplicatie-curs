import { defineConfig } from 'vitest/config';

// Testele de API (capitolul 14): toata aplicatia, cu baza de test.
// DATABASE_URL vine din baza-si-teste/tests/ruleaza.mjs (baza de test estudent-app-test) sau, altfel, din .env.
export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    env: { BREVO_API_KEY: '' },
    // pornirea unei aplicatii Nest poate dura cateva secunde pe un calculator lent
    hookTimeout: 30000,
    testTimeout: 30000,
    // fisierele folosesc aceeasi baza de date: pe rand, nu in paralel
    fileParallelism: false,
    setupFiles: ['dotenv/config'],
  },
});
