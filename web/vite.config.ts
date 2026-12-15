import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// In dezvoltare, Vite redirectioneaza cererile /api catre serverul NestJS (proxy).
// Astfel browserul vede o singura adresa (http://localhost:5173) si nu apar probleme de CORS.
const API = process.env.API_PROXY ?? 'http://localhost:3000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': API,
    },
  },
  // capitolul 14: testele componentelor ruleaza intr-un browser simulat (jsdom)
  test: {
    environment: 'jsdom',
  },
})
