// Accesul la serverul eStudent: functii si tipuri folosite de toate paginile.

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

// Cere de la server un raspuns JSON. <T> este tipul asteptat al raspunsului.
// Un raspuns cu cod de eroare (4xx, 5xx) devine o exceptie, cu un mesaj clar.
export async function getJson<T>(url: string): Promise<T> {
  const raspuns = await fetch(url)
  if (!raspuns.ok) {
    throw new Error(`Serverul a răspuns ${raspuns.status} la ${url}`)
  }
  return (await raspuns.json()) as T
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
