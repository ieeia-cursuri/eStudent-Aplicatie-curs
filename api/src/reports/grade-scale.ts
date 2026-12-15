import type { GradeBucket } from '@estudent/shared';

// Scara notelor: de la 1 la 10, promovat de la 5
export const MIN_GRADE = 1;
export const MAX_GRADE = 10;
export const PASS_GRADE = 5;

// O pereche (tuplu) [nota, numarul de note]: doua elemente, fiecare cu tipul si sensul lui
export type GradeCount = [nota: number, numar: number];

// Completeaza distributia cu notele care lipsesc (numar 0), in ordine, de la 1 la 10.
// counts: notele care apar efectiv, cu numarul lor.
export function fullDistribution(counts: GradeCount[]): GradeBucket[] {
  const byGrade = new Map(counts); // un Map se poate construi direct dintr-o lista de perechi
  const result: GradeBucket[] = [];
  for (let nota = MIN_GRADE; nota <= MAX_GRADE; nota++) {
    result.push({ nota, numar: byGrade.get(nota) ?? 0 });
  }
  return result;
}
