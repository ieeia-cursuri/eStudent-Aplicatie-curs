import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './api.ts'

// Clientul TanStack Query: pastreaza in memorie (cache) raspunsurile serverului.
// O cerere esuata se mai incearca o data, dar nu si erorile 4xx (de exemplu 404):
// acelasi raspuns ar veni si a doua oara.
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) => !(error instanceof ApiError && error.status < 500) && failures < 1,
      },
    },
  })
}
