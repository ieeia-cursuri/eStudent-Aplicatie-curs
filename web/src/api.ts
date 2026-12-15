// Accesul la serverul eStudent: functii si tipuri folosite de toate paginile.
import { loadSession } from './session.ts'

// Tipurile datelor primite de la server sunt in shared/ (aceleasi pentru server si interfata);
// le dam mai departe paginilor de aici, impreuna cu functiile de acces la server.
export type {
  AcademicYear,
  AuthUser,
  Candidate,
  Catalog,
  CatalogRow,
  ConfirmEmail,
  Discipline,
  Domain,
  EmailConfirmation,
  EnrolledStudent,
  Enrollment,
  EnrollmentGroup,
  EnrolStudents,
  EnrolStudentsResult,
  Grade,
  GradeBucket,
  GradeEntry,
  Group,
  GroupReport,
  Page,
  SaveGrades,
  SaveGradesResult,
  Session,
  SignIn,
  Specialization,
  Student,
  StudentDetail,
  StudentInput,
  StudentRow,
} from '@estudent/shared'
import type {
  ConfirmEmail,
  EmailConfirmation,
  EnrolStudents,
  EnrolStudentsResult,
  SaveGrades,
  SaveGradesResult,
  Session,
  SignIn,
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
  const raspuns = await fetch(url, { headers: authHeaders() })
  return readResponse<T>(raspuns, url)
}

// Antetul cu tokenul sesiunii (capitolul 9): serverul afla din el cine trimite cererea
function authHeaders(): Record<string, string> {
  const session = loadSession()
  return session ? { authorization: `Bearer ${session.token}` } : {}
}

// Ce se intampla cand serverul raspunde 401 (sesiune expirata): stabileste AuthProvider
let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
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
    headers: { 'content-type': 'application/json', ...authHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return readResponse<T>(raspuns, url)
}

async function readResponse<T>(raspuns: Response, url: string): Promise<T> {
  if (raspuns.status === 204) return undefined as T // 204 No Content: raspuns fara corp
  const data: unknown = await raspuns.json().catch(() => null) // corpul poate sa nu fie JSON
  // 401 pentru o cerere trimisa cu token: sesiunea nu mai este valabila
  if (raspuns.status === 401 && loadSession()) onUnauthorized()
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

// Capitolul 12: confirmarea adresei de email. Serverul raspunde cu adresa si un mesaj.
// Butonul "Retrimite mailul" de pe fisa (doar secretariatul)
export function resendConfirmation(id: number): Promise<EmailConfirmation> {
  return sendJson<EmailConfirmation>('POST', `/api/studenti/${id}/confirmare-email`)
}

// Pagina deschisa din linkul primit pe mail (ruta publica a serverului)
export function confirmEmail(token: string): Promise<EmailConfirmation> {
  const data: ConfirmEmail = { token }
  return sendJson<EmailConfirmation>('POST', '/api/confirmare-email', data)
}

// Catalogul (capitolul 7)
export function saveGrades(data: SaveGrades): Promise<SaveGradesResult> {
  return sendJson('PUT', '/api/catalog', data)
}

// Inscrierile (capitolul 8)
export function enrolStudents(data: EnrolStudents): Promise<EnrolStudentsResult> {
  return sendJson('POST', '/api/inscrieri', data)
}

// Autentificarea (capitolul 9): numele si parola -> tokenul si utilizatorul
export function signIn(nume_utilizator: string, parola: string): Promise<Session> {
  const data: SignIn = { nume_utilizator, parola }
  return sendJson<Session>('POST', '/api/autentificare', data)
}

