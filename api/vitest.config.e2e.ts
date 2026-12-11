import { defineConfig } from 'vitest/config';

// Testele e2e pornesc toata aplicatia, deci au nevoie de baza de date.
// 'dotenv/config' citeste .env (DATABASE_URL), daca variabila nu este deja setata;
// scriptul tests/ruleaza.mjs o seteaza spre baza de test (estudent-app-test).
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    // calculatoarele lente din laborator pornesc greu prima aplicatie Nest
    hookTimeout: 30000,
    testTimeout: 30000,
    include: ['**/*.e2e-spec.ts'],
    setupFiles: ['dotenv/config'],
  },
});
