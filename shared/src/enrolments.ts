// Capitolul 8: inscrierea studentilor in grupe, pe ani universitari.

// Un student inscris intr-o grupa, intr-un an universitar
export interface EnrolledStudent {
  pk_student_grupa: number;
  pk_student: number;
  nume_student: string;
  prenume_student: string;
}

// Un student care se poate inscrie in anul ales: nu este inca inscris in acel an
export interface Candidate {
  pk_student: number;
  nume_student: string;
  prenume_student: string;
  ultima_grupa: string | null; // de exemplu "6403 (2025-2026)"; null = nu a fost inscris niciodata
}

// Cererea POST /api/inscrieri: studentii (cheile lor), grupa si anul universitar
export interface EnrolStudents {
  pk_grupa: number;
  pk_an_universitar: number;
  studenti: number[];
}

// Raspunsul la POST /api/inscrieri
export interface EnrolStudentsResult {
  inscrisi: number;
}
