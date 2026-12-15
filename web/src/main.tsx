import type { ServerStatus } from '@estudent/shared'
import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './components/AuthProvider.tsx'
import { createQueryClient } from './query-client.ts'

const queryClient = createQueryClient()

// Inainte de prima afisare intrebam serverul cum se simte (GET /api/stare, prin proxy-ul Vite).
// Daca serverul nu raspunde, status ramane null, iar pagina spune asta.
const status = await fetch('/api/stare')
  .then((r) => (r.ok ? (r.json() as Promise<ServerStatus>) : null))
  .catch(() => null)

// Punctul de pornire al interfetei: componenta App este desenata in <div id="root">.
// BrowserRouter leaga rutele aplicatiei de adresa din bara browserului;
// QueryClientProvider da tuturor componentelor acces la cache-ul TanStack Query;
// AuthProvider le da utilizatorul autentificat (capitolul 9).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <App status={status} />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
