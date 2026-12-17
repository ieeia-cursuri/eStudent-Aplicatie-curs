import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

import type { ServerStatus } from '@estudent/shared'
import { BrowserRouter } from 'react-router/internal/react-server-client'

// Inainte de prima afisare intrebam serverul cum se simte (GET /api/stare, prin proxy-ul Vite).
// Daca serverul nu raspunde, status ramane null, iar pagina spune asta.
const status = await fetch('/api/stare')
  .then((r) => (r.ok ? (r.json() as Promise<ServerStatus>) : null))
  .catch(() => null)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App status={status} />
    </BrowserRouter>
  </StrictMode>,
)