import { defineConfig } from 'vitest/config';

// Testele unitare (capitolul 14): fisierele *.spec.ts de langa cod, fara baza de date.
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    // fara cheie Brevo in teste: niciun mail real, oricare ar fi continutul lui api/.env
    env: { BREVO_API_KEY: '' },
  },
});
