import { vi } from 'vitest'

// Un raspuns simulat cu un cod anume (de exemplu 400, cu mesajele de eroare).
// Capitolul 12: un corp de tip text se trimite ca atare (un fisier), cu antetele date.
export class Reply {
  status: number
  body: unknown
  headers: Record<string, string>
  constructor(status: number, body: unknown, headers: Record<string, string> = {}) {
    this.status = status
    this.body = body
    this.headers = headers
  }
}

// Inlocuieste functia globala fetch cu una simulata. Cheile din "raspunsuri" sunt adrese
// ('/api/domenii', pentru GET) sau metoda si adresa ('POST /api/studenti').
// Valoarea este JSON-ul intors cu 200, sau un Reply cu alt cod; orice alta cerere primeste 404.
// Testele interfetei nu au nevoie de server sau de baza de date.
export function mockFetch(raspunsuri: Record<string, unknown>) {
  const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const adresa = String(url)
    const metoda = init?.method ?? 'GET'
    const cheie = metoda === 'GET' ? adresa : `${metoda} ${adresa}`
    if (cheie in raspunsuri) {
      const r = raspunsuri[cheie]
      const reply = r instanceof Reply ? r : new Reply(200, r)
      if (reply.status === 204) return new Response(null, { status: 204 }) // fara corp
      if (typeof reply.body === 'string') return new Response(reply.body, { status: reply.status, headers: reply.headers })
      return new Response(JSON.stringify(reply.body), {
        status: reply.status,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 })
  })
  vi.stubGlobal('fetch', f)
  return f
}

// Corpul JSON trimis la apelul cu numarul "index" al lui fetch
export function sentBody(f: ReturnType<typeof mockFetch>, index: number): unknown {
  const init = f.mock.calls[index][1]
  return JSON.parse(String(init?.body))
}
