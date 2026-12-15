// Studentii (din capitolul 3).

// O pagina dintr-o lista lunga: elementele paginii si informatiile pentru paginare.
export interface Page<T> {
  elemente: T[];
  total: number; // cate linii respecta filtrul, in total
  pagina: number;
  pe_pagina: number;
}

// O linie din lista studentilor (doar coloanele afisate in tabel): GET /api/studenti
export interface StudentRow {
  pk_student: number;
  nume_student: string;
  prenume_student: string;
  nr_matricol: number | null;
  email: string | null;
}
