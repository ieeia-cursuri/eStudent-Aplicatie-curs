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
  StudentRow,
} from '@estudent/shared'

// Cere de la server un raspuns JSON. <T> este tipul asteptat al raspunsului.
// Un raspuns cu cod de eroare (4xx, 5xx) devine o exceptie, cu un mesaj clar.
export async function getJson<T>(url: string): Promise<T> {
  const raspuns = await fetch(url)
  if (!raspuns.ok) {
    throw new Error(`Serverul a răspuns ${raspuns.status} la ${url}`)
  }
  return (await raspuns.json()) as T
}

