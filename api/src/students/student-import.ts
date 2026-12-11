import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { parseCsv } from '../common/csv.js';
import { CreateStudentDto } from './dto/create-student.dto.js';

// Capitolul 12: citirea unui fisier CSV cu studenti noi.
// Prima linie (antetul) are exact coloanele de mai jos; urmeaza cate un student pe linie:
//   nume_student;prenume_student;nr_matricol;data_nasterii;email
//   Popa;Ana;1101;2006-04-12;ana.popa@student.exemplu.ro
export const IMPORT_COLUMNS = [
  'nume_student',
  'prenume_student',
  'nr_matricol',
  'data_nasterii',
  'email',
] as const;

// cel mult atatea linii intr-un fisier (o grupa de anul I are ~30 de studenti)
export const MAX_IMPORT_ROWS = 500;

export interface ImportResult {
  students: CreateStudentDto[]; // liniile corecte
  errors: string[]; // "Linia 3: Numele este obligatoriu"
}

// Verifica fiecare linie cu ACELEASI reguli ca formularul (CreateStudentDto):
// plainToInstance face din obiectul simplu un CreateStudentDto (cu decoratorii lui),
// iar validate() intoarce lista regulilor incalcate. ValidationPipe face acelasi lucru
// pentru corpul JSON; aici il apelam noi, pentru ca datele vin dintr-un fisier.
export async function readStudentsCsv(text: string): Promise<ImportResult> {
  const [header, ...lines] = parseCsv(text);
  if (!header || header.map((h) => h.trim()).join(';') !== IMPORT_COLUMNS.join(';')) {
    return { students: [], errors: [`Prima linie trebuie să fie: ${IMPORT_COLUMNS.join(';')}`] };
  }
  if (lines.length === 0) return { students: [], errors: ['Fișierul nu conține niciun student'] };
  if (lines.length > MAX_IMPORT_ROWS) {
    return { students: [], errors: [`Fișierul are mai mult de ${MAX_IMPORT_ROWS} de studenți`] };
  }

  const students: CreateStudentDto[] = [];
  const errors: string[] = [];
  for (const [index, cells] of lines.entries()) {
    const lineNumber = index + 2; // numerotarea din editor: antetul este linia 1
    if (cells.length !== IMPORT_COLUMNS.length) {
      errors.push(`Linia ${lineNumber}: are ${cells.length} coloane în loc de ${IMPORT_COLUMNS.length}`);
      continue;
    }
    const dto = plainToInstance(CreateStudentDto, toPlainStudent(cells));
    const problems = await validate(dto, { whitelist: true, forbidNonWhitelisted: true, stopAtFirstError: true });
    if (problems.length > 0) {
      const messages = problems.flatMap((p) => Object.values(p.constraints ?? {}));
      errors.push(`Linia ${lineNumber}: ${messages.join('; ')}`);
    } else {
      students.push(dto);
    }
  }
  return { students, errors };
}

// Celulele (texte) -> obiectul cu campurile DTO-ului. O celula goala inseamna "lipseste".
// Numarul matricol devine numar doar daca are numai cifre; altfel ramane text,
// iar regula @IsInt din DTO da mesajul potrivit.
function toPlainStudent(cells: string[]): Record<string, string | number | undefined> {
  const [nume, prenume, matricol, dataNasterii, email] = cells.map((c) => c.trim());
  return {
    nume_student: nume,
    prenume_student: prenume,
    nr_matricol: matricol === '' ? undefined : /^\d+$/.test(matricol) ? Number(matricol) : matricol,
    data_nasterii: dataNasterii || undefined,
    email: email || undefined,
  };
}
