// Accesul la serverul eStudent: functii si tipuri folosite de toate paginile.

// Tipurile datelor primite de la server sunt in shared/ (aceleasi pentru server si interfata);
// le dam mai departe paginilor de aici, impreuna cu functiile de acces la server.
export type {
  Discipline,
  Domain,
  Enrollment,
  EnrollmentGroup,
  Grade,
  Group,
  Page,
  Specialization,
  Student,
  StudentDetail,
  StudentInput,
  StudentRow,
} from '@estudent/shared'
import type { Student, StudentInput } from '@estudent/shared'

// Cere de la server un raspuns JSON. <T> este tipul asteptat al raspunsului.
// Un raspuns cu cod de eroare (4xx, 5xx) devine o exceptie, cu un mesaj clar.
export async function getJson<T>(url: string): Promise<T> {
  const raspuns = await fetch(url)
  if (!raspuns.ok) {
    throw new Error(`Serverul a răspuns ${raspuns.status} la ${url}`)
  }
  return (await raspuns.json()) as T
}

// Trimite date JSON la server (POST = creare, PATCH = modificare) si intoarce raspunsul.
// La un raspuns cu eroare, mesajele serverului devin mesajul exceptiei (cate unul pe linie).
export async function sendJson<T>(method: 'POST' | 'PATCH', url: string, body: unknown): Promise<T> {
  const raspuns = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data: unknown = await raspuns.json()
  if (!raspuns.ok) {
    throw new Error(errorMessages(data).join('\n'))
  }
  return data as T
}

// Mesajele dintr-un raspuns de eroare NestJS: { message: 'text' } sau { message: ['text', ...] }.
// data are tipul unknown: nu stim ce a trimis serverul, deci verificam inainte sa folosim.
function errorMessages(data: unknown): string[] {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = data.message
    return Array.isArray(message) ? message.map(String) : [String(message)]
  }
  return ['Eroare necunoscută']
}

export function createStudent(student: StudentInput): Promise<Student> {
  return sendJson<Student>('POST', '/api/studenti', student)
}

// Partial: oricare dintre campuri poate lipsi (se trimit doar cele schimbate)
export function updateStudent(id: number, changes: Partial<StudentInput>): Promise<Student> {
  return sendJson<Student>('PATCH', `/api/studenti/${id}`, changes)
}
