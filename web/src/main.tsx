import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './components/AuthProvider.tsx'
import { createQueryClient } from './query-client.ts'

const queryClient = createQueryClient()

// Punctul de pornire al interfetei: componenta App este desenata in <div id="root">.
// BrowserRouter leaga rutele aplicatiei de adresa din bara browserului;
// QueryClientProvider da tuturor componentelor acces la cache-ul TanStack Query;
// AuthProvider le da utilizatorul autentificat (capitolul 9).
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
