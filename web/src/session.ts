import type { Role } from './roles.ts'

// Sesiunea utilizatorului (capitolul 9): tokenul primit la autentificare si datele utilizatorului.
// O pastram in localStorage, ca sa ramana dupa reincarcarea paginii sau redeschiderea browserului.

// Utilizatorul autentificat, asa cum il trimite serverul
export interface AuthUser {
  pk_utilizator: number
  nume_utilizator: string
  nume_complet: string
  rol: Role // capitolul 10: unul dintre cele trei roluri, nu orice text
  pk_student: number | null
}

export interface Session {
  token: string
  utilizator: AuthUser
}

const KEY = 'estudent.sesiune'

// localStorage pastreaza doar texte: obiectul se scrie ca JSON si se citeste inapoi cu JSON.parse
export function loadSession(): Session | null {
  const text = localStorage.getItem(KEY)
  if (!text) return null
  try {
    return JSON.parse(text) as Session
  } catch {
    return null // un text stricat inseamna "fara sesiune"
  }
}

export function saveSession(session: Session): void {
  localStorage.setItem(KEY, JSON.stringify(session))
}

export function clearSession(): void {
  localStorage.removeItem(KEY)
}
