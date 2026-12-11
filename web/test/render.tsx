import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App.tsx'
import { createQueryClient } from '../src/query-client.ts'

// Deseneaza aplicatia la o adresa data, ca in browser:
//   MemoryRouter - un router care tine adresa in memorie, potrivit pentru teste;
//   un QueryClient nou pentru fiecare test, ca testele sa nu-si imparta cache-ul.
export function renderAt(address: string) {
  const queryClient = createQueryClient()
  queryClient.setDefaultOptions({ queries: { retry: false } }) // in teste, o eroare apare imediat
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
