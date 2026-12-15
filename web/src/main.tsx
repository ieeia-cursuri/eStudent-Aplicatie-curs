import type { ServerStatus } from '@estudent/shared'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'

// Inainte de prima afisare intrebam serverul cum se simte (GET /api/stare, prin proxy-ul Vite).
// Daca serverul nu raspunde, status ramane null, iar pagina spune asta.
const status = await fetch('/api/stare')
  .then((r) => (r.ok ? (r.json() as Promise<ServerStatus>) : null))
  .catch(() => null)

// Punctul de pornire al interfetei: componenta App este desenata in <div id="root">.
// BrowserRouter leaga rutele aplicatiei de adresa din bara browserului.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App status={status} />
    </BrowserRouter>
  </StrictMode>,
)
