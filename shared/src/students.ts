// Studentii (din capitolul 3).
import type { Group, Specialization } from './faculty.js';

// O pagina dintr-o lista lunga: elementele paginii si informatiile pentru paginare.
export interface Page<T> {
  elemente: T[];
  total: number; // cate linii respecta filtrul, in total
  pagina: number;
  pe_pagina: number;
}

// Un student (toate coloanele tabelei studenti), asa cum soseste in JSON
export interface Student {
  pk_student: number;
  nume_student: string;
  prenume_student: string;
  nr_matricol: number | null;
  data_nasterii: string | null; // data vine ca text: "2004-03-12T00:00:00.000Z"
  email: string | null;
}

// O linie din lista studentilor: studentul, fara data nasterii (GET /api/studenti)
export type StudentRow = Omit<Student, 'data_nasterii'>;

// Capitolul 4: fisa studentului (GET /api/studenti/:id)
export interface Discipline {
  pk_disciplina: number;
  cod_disciplina: string;
  denumire_disciplina: string;
  semestru: number;
  credite: number;
  tip_disciplina: string; // OB, OP, FC
}

// O nota, cu disciplina ei
export interface Grade {
  pk_nota: number;
  nota: number;
  data_examen: string;
  discipline: Discipline;
}

// Grupa unei inscrieri, cu specializarea si anul de studiu
export interface EnrollmentGroup extends Group {
  specializari: Pick<Specialization, 'cod_specializare' | 'descriere_specializare'>;
  ani_studiu: { cod_an_studiu: string; descriere_an_studiu: string | null };
}

// Inscrierea studentului intr-un an universitar, cu notele si rezultatele anului
export interface Enrollment {
  pk_student_grupa: number;
  ani_universitari: { cod_an_universitar: string };
  grupe: EnrollmentGroup;
  note: Grade[];
  media_ponderata: number | null;
  credite_obtinute: number;
}

// Fisa studentului: datele lui si inscrierile pe ani
export interface StudentDetail extends Student {
  studenti_grupe: Enrollment[];
  email_confirmat_la: string | null; // capitolul 12: momentul confirmarii adresei; null = neconfirmata
}

// Capitolul 5: datele trimise la crearea unui student (POST /api/studenti).
// Fara cheie (o da baza de date); campurile care pot lipsi sunt optionale.
// La modificare (PATCH) se trimit doar campurile schimbate: Partial<StudentInput>.
export interface StudentInput {
  nume_student: string;
  prenume_student: string;
  nr_matricol?: number | null;
  data_nasterii?: string | null;
  email?: string | null;
}
