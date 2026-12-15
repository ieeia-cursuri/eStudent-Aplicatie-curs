// Conversiile dintre datele unui student si valorile campurilor din formular
import type { Student, StudentInput } from './api.ts'

// Valorile din campurile formularului: intr-un <input> totul este text
export interface FormValues {
  nume_student: string
  prenume_student: string
  nr_matricol: string
  data_nasterii: string
  email: string
}

export const EMPTY: FormValues = { nume_student: '', prenume_student: '', nr_matricol: '', data_nasterii: '', email: '' }

// Student (de la server) -> valorile campurilor
export function toFormValues(s: Student): FormValues {
  return {
    nume_student: s.nume_student,
    prenume_student: s.prenume_student,
    nr_matricol: s.nr_matricol === null ? '' : String(s.nr_matricol),
    data_nasterii: s.data_nasterii?.slice(0, 10) ?? '', // "2004-03-12T00:00:00.000Z" -> "2004-03-12"
    email: s.email ?? '',
  }
}

// Valorile campurilor -> datele trimise serverului. Un camp optional gol devine null.
export function toStudentInput(v: FormValues): StudentInput {
  return {
    nume_student: v.nume_student.trim(),
    prenume_student: v.prenume_student.trim(),
    nr_matricol: v.nr_matricol === '' ? null : Number(v.nr_matricol),
    data_nasterii: v.data_nasterii || null,
    email: v.email.trim() || null,
  }
}
