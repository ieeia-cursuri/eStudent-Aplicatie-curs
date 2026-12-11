// Calculele situatiei scolare. Functii "pure": rezultatul depinde doar de argumente,
// fara baza de date, deci se testeaza usor (average.spec.ts).

// Ce ne trebuie dintr-o nota pentru calcule: valoarea si creditele disciplinei
export interface GradeCredits {
  nota: number;
  credite: number;
}

// Media ponderata cu creditele: suma(nota x credite) / suma(credite), rotunjita la 2 zecimale.
// null daca nu exista note (sau toate disciplinele au 0 credite).
export function weightedAverage(grades: GradeCredits[]): number | null {
  const credits = grades.reduce((sum, g) => sum + g.credite, 0);
  if (credits === 0) return null;
  const points = grades.reduce((sum, g) => sum + g.nota * g.credite, 0);
  return Math.round((points / credits) * 100) / 100;
}

// Creditele obtinute: doar disciplinele promovate (nota cel putin 5)
export function earnedCredits(grades: GradeCredits[]): number {
  return grades.filter((g) => g.nota >= 5).reduce((sum, g) => sum + g.credite, 0);
}
