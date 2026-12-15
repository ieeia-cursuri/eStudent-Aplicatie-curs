// Accesul la serverul eStudent: functii si tipuri folosite de toate paginile.

// Tipurile datelor primite de la server sunt in shared/ (aceleasi pentru server si interfata);
// le dam mai departe paginilor de aici, impreuna cu functiile de acces la server.
export type {
  AcademicYear,
  Candidate,
  Catalog,
  CatalogRow,
  Discipline,
  Domain,
  EnrolledStudent,
  Enrollment,
  EnrollmentGroup,
  EnrolStudents,
  EnrolStudentsResult,
  Grade,
  GradeEntry,
  Group,
  Page,
  SaveGrades,
  SaveGradesResult,
  Specialization,
  Student,
  StudentDetail,
  StudentInput,
  StudentRow,
} from '@estudent/shared'
import type {
  EnrolStudents,
  EnrolStudentsResult,
  SaveGrades,
  SaveGradesResult,
  Student,
  StudentInput,
} from '@estudent/shared'

// O eroare primita de la server: codul HTTP si mesajele trimise de server (capitolul 6).
// Clasa extinde Error, deci se poate arunca si prinde ca orice exceptie.
export class ApiError extends Error {
  readonly status: number
  readonly messages: string[]

  constructor(status: number, messages: string[]) {
    super(messages.join('\n')) // constructorul clasei Error primeste mesajul
    this.name = 'ApiError'
    this.status = status
    this.messages = messages
  }
}

// Cere de la server un raspuns JSON. <T> este tipul asteptat al raspunsului.
// Un raspuns cu cod de eroare (4xx, 5xx) devine un ApiError, cu mesajele serverului.
export async function getJson<T>(url: string): Promise<T> {
  const raspuns = await fetch(url)
  return readResponse<T>(raspuns, url)
}

// Trimite o cerere care modifica date: POST = creare, PUT = inlocuire, PATCH = modificare,
// DELETE = stergere.
export async function sendJson<T>(
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  body?: unknown,
): Promise<T> {
  const raspuns = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return readResponse<T>(raspuns, url)
}

async function readResponse<T>(raspuns: Response, url: string): Promise<T> {
  if (raspuns.status === 204) return undefined as T // 204 No Content: raspuns fara corp
  const data: unknown = await raspuns.json().catch(() => null) // corpul poate sa nu fie JSON
  if (!raspuns.ok) {
    throw new ApiError(raspuns.status, errorMessages(data) ?? [`Serverul a răspuns ${raspuns.status} la ${url}`])
  }
  return data as T
}

// Mesajele dintr-un raspuns de eroare NestJS: { message: 'text' } sau { message: ['text', ...] }.
// data are tipul unknown: nu stim ce a trimis serverul, deci verificam inainte sa folosim.
function errorMessages(data: unknown): string[] | undefined {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = data.message
    return Array.isArray(message) ? message.map(String) : [String(message)]
  }
  return undefined
}

export function createStudent(student: StudentInput): Promise<Student> {
  return sendJson<Student>('POST', '/api/studenti', student)
}

// Partial: oricare dintre campuri poate lipsi (se trimit doar cele schimbate)
export function updateStudent(id: number, changes: Partial<StudentInput>): Promise<Student> {
  return sendJson<Student>('PATCH', `/api/studenti/${id}`, changes)
}

export function deleteStudent(id: number): Promise<void> {
  return sendJson<void>('DELETE', `/api/studenti/${id}`)
}

// Catalogul (capitolul 7)
export function saveGrades(data: SaveGrades): Promise<SaveGradesResult> {
  return sendJson('PUT', '/api/catalog', data)
}

// Inscrierile (capitolul 8)
export function enrolStudents(data: EnrolStudents): Promise<EnrolStudentsResult> {
  return sendJson('POST', '/api/inscrieri', data)
}
