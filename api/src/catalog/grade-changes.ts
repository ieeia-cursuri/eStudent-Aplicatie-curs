// Ce trebuie scris in baza de date cand profesorul salveaza catalogul.
// Functie pura: primeste notele actuale si cele trimise, intoarce lista operatiilor.

// O nota trimisa din catalog: null = fara nota (o nota existenta se sterge)
export interface GradeEntry {
  pk_student_grupa: number;
  nota: number | null;
}

export interface GradeChanges {
  create: { pk_student_grupa: number; nota: number }[]; // note noi
  update: { pk_student_grupa: number; nota: number }[]; // note schimbate
  remove: number[]; // inscrierile carora li se sterge nota
}

// current: pentru fiecare inscriere (pk_student_grupa), nota actuala sau null
export function planGradeChanges(current: Map<number, number | null>, submitted: GradeEntry[]): GradeChanges {
  const changes: GradeChanges = { create: [], update: [], remove: [] };
  for (const { pk_student_grupa, nota } of submitted) {
    const old = current.get(pk_student_grupa) ?? null;
    if (old === nota) continue; // nimic nou
    if (nota === null) changes.remove.push(pk_student_grupa);
    else if (old === null) changes.create.push({ pk_student_grupa, nota });
    else changes.update.push({ pk_student_grupa, nota });
  }
  return changes;
}
