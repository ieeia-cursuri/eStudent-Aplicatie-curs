import { planGradeChanges } from './grade-changes.js';

// Test unitar pentru o functie pura: datele de intrare si rezultatul asteptat, fara baza de date.
describe('planGradeChanges', () => {
  // inscrierile 1 si 2 au note, 3 si 4 nu
  const current = new Map<number, number | null>([
    [1, 8],
    [2, 5],
    [3, null],
    [4, null],
  ]);

  it('imparte notele trimise in adaugari, modificari si stergeri', () => {
    const changes = planGradeChanges(current, [
      { pk_student_grupa: 1, nota: 9 }, // 8 -> 9: modificare
      { pk_student_grupa: 2, nota: null }, // 5 -> fara nota: stergere
      { pk_student_grupa: 3, nota: 10 }, // fara nota -> 10: adaugare
      { pk_student_grupa: 4, nota: null }, // fara nota, ramane fara nota
    ]);
    expect(changes).toEqual({
      create: [{ pk_student_grupa: 3, nota: 10 }],
      update: [{ pk_student_grupa: 1, nota: 9 }],
      remove: [2],
    });
  });

  it('notele neschimbate nu produc nicio operatie', () => {
    expect(planGradeChanges(current, [{ pk_student_grupa: 1, nota: 8 }])).toEqual({
      create: [],
      update: [],
      remove: [],
    });
  });
});
