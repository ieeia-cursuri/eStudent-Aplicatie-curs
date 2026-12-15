// Capitolul 7: catalogul (notele unei grupe la o disciplina, intr-un an universitar).

export interface AcademicYear {
  pk_an_universitar: number;
  cod_an_universitar: string;
}

// O linie din catalog: studentul inscris in grupa si nota lui la disciplina (sau null)
export interface CatalogRow {
  pk_student_grupa: number;
  pk_student: number;
  nume_student: string;
  prenume_student: string;
  nota: number | null;
  data_examen: string | null; // data vine ca text
}

// Raspunsul la GET /api/catalog?grupa=..&disciplina=..&an=..
export interface Catalog {
  grupa: string;
  disciplina: string;
  an_universitar: string;
  randuri: CatalogRow[];
}

// O nota trimisa din catalog: null = fara nota (o nota existenta se sterge)
export interface GradeEntry {
  pk_student_grupa: number;
  nota: number | null;
}

// Cererea PUT /api/catalog: grupa, disciplina, anul universitar, data examenului si notele
export interface SaveGrades {
  grupa: number;
  disciplina: number;
  an: number;
  data_examen: string;
  note: GradeEntry[];
}

// Raspunsul la PUT /api/catalog: cate note s-au adaugat, modificat si sters
export interface SaveGradesResult {
  adaugate: number;
  modificate: number;
  sterse: number;
}
