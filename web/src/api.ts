// Accesul la serverul eStudent: functii si tipuri folosite de toate paginile.
import { loadSession, type Session } from './session.ts'

// Tipurile datelor primite de la server (aceleasi nume de campuri ca in baza de date)
export interface Domain {
  pk_domeniu: number
  cod_domeniu: string
  descriere_domeniu: string | null
}

export interface Specialization {
  pk_specializare: number
  cod_specializare: string
  descriere_specializare: string | null
  pk_domeniu: number
  activ: string // 'D' = activa, 'N' = inactiva
}

export interface Group {
  pk_grupa: number
  cod_grupa: string
  descriere_grupa: string | null
  pk_specializare: number
  pk_an_studiu: number
}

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

// O pagina dintr-o lista lunga: elementele paginii si cate sunt in total
export interface Page<T> {
  elemente: T[]
  total: number
  pagina: number
  pe_pagina: number
}

// Un student (toate coloanele tabelei studenti)
export interface Student {
  pk_student: number
  nume_student: string
  prenume_student: string
  nr_matricol: number | null
  data_nasterii: string | null // data vine ca text: "2004-03-12T00:00:00.000Z"
  email: string | null
}

// Un rand din lista studentilor: studentul, fara data nasterii
export type StudentRow = Omit<Student, 'data_nasterii'>

export interface Discipline {
  pk_disciplina: number
  cod_disciplina: string
  denumire_disciplina: string
  semestru: number
  credite: number
  tip_disciplina: string // OB, OP, FC
}

// O nota, cu disciplina ei
export interface Grade {
  pk_nota: number
  nota: number
  data_examen: string
  discipline: Discipline
}

// Grupa unei inscrieri, cu specializarea si anul de studiu
export interface EnrollmentGroup extends Group {
  specializari: Pick<Specialization, 'cod_specializare' | 'descriere_specializare'>
  ani_studiu: { cod_an_studiu: string; descriere_an_studiu: string | null }
}

// Inscrierea studentului intr-un an universitar, cu notele si rezultatele anului
export interface Enrollment {
  pk_student_grupa: number
  ani_universitari: { cod_an_universitar: string }
  grupe: EnrollmentGroup
  note: Grade[]
  media_ponderata: number | null
  credite_obtinute: number
}

// Fisa studentului: datele lui si inscrierile pe ani
export interface StudentDetail extends Student {
  studenti_grupe: Enrollment[]
}

// Datele trimise la crearea sau modificarea unui student (fara cheie: o da baza de date)
export type StudentInput = Omit<Student, 'pk_student'>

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
export interface AcademicYear {
  pk_an_universitar: number
  cod_an_universitar: string
}

// O linie din catalog: studentul inscris in grupa si nota lui la disciplina (sau null)
export interface CatalogRow {
  pk_student_grupa: number
  pk_student: number
  nume_student: string
  prenume_student: string
  nota: number | null
  data_examen: string | null
}

export interface Catalog {
  grupa: string
  disciplina: string
  an_universitar: string
  randuri: CatalogRow[]
}

export interface SaveGrades {
  grupa: number
  disciplina: number
  an: number
  data_examen: string
  note: { pk_student_grupa: number; nota: number | null }[]
}

export function saveGrades(data: SaveGrades): Promise<{ adaugate: number; modificate: number; sterse: number }> {
  return sendJson('PUT', '/api/catalog', data)
}

// Inscrierile (capitolul 8)
// Un student inscris intr-o grupa, intr-un an universitar
export interface EnrolledStudent {
  pk_student_grupa: number
  pk_student: number
  nume_student: string
  prenume_student: string
}

// Un student care se poate inscrie in anul ales: nu este inca inscris in acel an
export interface Candidate {
  pk_student: number
  nume_student: string
  prenume_student: string
  ultima_grupa: string | null // de exemplu "6403 (2025-2026)"; null = nu a fost inscris niciodata
}

export interface EnrolStudents {
  pk_grupa: number
  pk_an_universitar: number
  studenti: number[]
}

export function enrolStudents(data: EnrolStudents): Promise<{ inscrisi: number }> {
  return sendJson('POST', '/api/inscrieri', data)
}

// Autentificarea (capitolul 9): numele si parola -> tokenul si utilizatorul
export function signIn(nume_utilizator: string, parola: string): Promise<Session> {
  return sendJson<Session>('POST', '/api/autentificare', { nume_utilizator, parola })
}

// Rapoartele (capitolul 11)
export interface GroupReport {
  pk_grupa: number
  cod_grupa: string
  studenti: number
  promovati: number
  media: number | null
}

// Fisierele (capitolul 12)
// Descarca un fisier de la server: continutul (un Blob, adica octeti cu un tip) si numele
// lui, din antetul Content-Disposition: attachment; filename="catalog-6403-SAD1-2025-2026.csv"
export async function downloadFile(url: string): Promise<{ blob: Blob; fileName: string }> {
  const raspuns = await fetch(url, { headers: authHeaders() })
  if (!raspuns.ok) await readResponse(raspuns, url) // arunca ApiError, cu mesajul serverului
  const disposition = raspuns.headers.get('content-disposition') ?? ''
  const fileName = /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'fisier'
  return { blob: await raspuns.blob(), fileName }
}

// Trimite un formular cu fisiere (FormData). FARA antetul content-type: browserul il pune
// singur, "multipart/form-data; boundary=...", cu sirul care desparte partile formularului.
export async function sendForm<T>(url: string, form: FormData): Promise<T> {
  const raspuns = await fetch(url, { method: 'POST', headers: authHeaders(), body: form })
  return readResponse<T>(raspuns, url)
}

// File = un fisier ales de utilizator (din <input type="file">); File extinde Blob cu name
export function importStudents(file: File): Promise<{ importati: number }> {
  const form = new FormData()
  form.append('fisier', file) // numele campului asteptat de FileInterceptor('fisier')
  return sendForm('/api/studenti/import', form)
}
