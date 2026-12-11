import { vi } from 'vitest'

// Inlocuieste functia globala fetch cu una simulata: pentru fiecare adresa din
// "raspunsuri" intoarce JSON-ul dat; orice alta adresa primeste 404.
// Testele interfetei nu au nevoie de server sau de baza de date.
export function mockFetch(raspunsuri: Record<string, unknown>) {
  const f = vi.fn(async (url: string | URL | Request) => {
    const adresa = String(url)
    if (adresa in raspunsuri) {
      return new Response(JSON.stringify(raspunsuri[adresa]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 })
  })
  vi.stubGlobal('fetch', f)
  return f
}
