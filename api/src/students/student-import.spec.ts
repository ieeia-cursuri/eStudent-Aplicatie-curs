import { describe, expect, it } from 'vitest';
import { readStudentsCsv } from './student-import.js';

const HEADER = 'nume_student;prenume_student;nr_matricol;data_nasterii;email';

describe('readStudentsCsv', () => {
  it('citeste studentii corecti; celulele goale lipsesc', async () => {
    const { students, errors } = await readStudentsCsv(
      `${HEADER}\r\nPopa;Ana;1101;2006-04-12;ana.popa@student.exemplu.ro\r\nRusu;Dan;;;\r\n`,
    );
    expect(errors).toEqual([]);
    expect(students).toEqual([
      {
        nume_student: 'Popa',
        prenume_student: 'Ana',
        nr_matricol: 1101,
        data_nasterii: '2006-04-12',
        email: 'ana.popa@student.exemplu.ro',
      },
      { nume_student: 'Rusu', prenume_student: 'Dan' },
    ]);
  });

  it('da cate un mesaj pentru fiecare linie gresita, cu numarul liniei', async () => {
    const { students, errors } = await readStudentsCsv(
      `${HEADER}\n;Ana;;;\nRusu;Dan;12a;2006-13-01;\nPopa;Ion;;\n`,
    );
    expect(students).toEqual([]);
    expect(errors).toEqual([
      'Linia 2: Numele este obligatoriu',
      'Linia 3: Numărul matricol trebuie să fie un număr întreg; Data nașterii are forma AAAA-LL-ZZ',
      'Linia 4: are 4 coloane în loc de 5',
    ]);
  });

  it('cere antetul exact si cel putin un student', async () => {
    expect((await readStudentsCsv('nume;prenume\nPopa;Ana\n')).errors[0]).toMatch(/^Prima linie trebuie/);
    expect((await readStudentsCsv(`${HEADER}\n`)).errors).toEqual(['Fișierul nu conține niciun student']);
  });
});
