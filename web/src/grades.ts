// Regulile pentru o nota scrisa in catalog: text gol (fara nota) sau un intreg intre 1 si 10.
// Aceleasi reguli le verifica si serverul; aici le folosim ca utilizatorul sa vada imediat greseala.
export function isValidGrade(text: string): boolean {
  if (text === '') return true
  const n = Number(text)
  return Number.isInteger(n) && n >= 1 && n <= 10
}

// Textul din camp -> nota trimisa serverului
export function toGrade(text: string): number | null {
  return text === '' ? null : Number(text)
}
