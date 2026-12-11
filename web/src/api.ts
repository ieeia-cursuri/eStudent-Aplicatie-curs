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

// Un rand din lista studentilor
export interface StudentRow {
  pk_student: number
  nume_student: string
  prenume_student: string
  nr_matricol: number | null
  email: string | null
}
