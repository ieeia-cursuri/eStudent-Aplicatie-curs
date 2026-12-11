import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App.tsx'
import { AuthProvider } from '../src/components/AuthProvider.tsx'
import { createQueryClient } from '../src/query-client.ts'
import { clearSession, saveSession, type Session } from '../src/session.ts'

// Sesiunea folosita implicit de teste: secretariatul, autentificat (capitolul 9)
export const SECRETARIAT: Session = {
  token: 'token-de-test',
  utilizator: {
    pk_utilizator: 1,
    nume_utilizator: 'secretariat',
    nume_complet: 'Secretariatul facultății',
    rol: 'secretariat',
    pk_student: null,
  },
}

// Celelalte roluri (capitolul 10)
export const PROFESOR: Session = {
  token: 'token-profesor',
  utilizator: {
    pk_utilizator: 2,
    nume_utilizator: 'profesor',
    nume_complet: 'Profesor de laborator',
    rol: 'profesor',
    pk_student: null,
  },
}
export const STUDENT: Session = {
  token: 'token-student',
  utilizator: {
    pk_utilizator: 3,
    nume_utilizator: 'ioana.andries',
    nume_complet: 'Ioana Andrieș',
    rol: 'student',
    pk_student: 1,
  },
}

// Deseneaza aplicatia la o adresa data, ca in browser:
//   MemoryRouter - un router care tine adresa in memorie, potrivit pentru teste;
//   un QueryClient nou pentru fiecare test, ca testele sa nu-si imparta cache-ul.
//   session - utilizatorul autentificat; null = nimeni (pagina de autentificare).
export function renderAt(address: string, session: Session | null = SECRETARIAT) {
  if (session) saveSession(session)
  else clearSession()
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({ queries: { retry: false } }) // in teste, o eroare apare imediat
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[address]}>
          <App />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}
