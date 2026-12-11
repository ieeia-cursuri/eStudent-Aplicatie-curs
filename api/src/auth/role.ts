// Rolurile utilizatorilor (coloana utilizatori.rol, constrangerea ck_utilizatori_rol).
// "as const": lista nu se mai poate modifica, iar elementele au tipurile literale
// 'secretariat' | 'profesor' | 'student', nu simplul tip string.
export const ROLES = ['secretariat', 'profesor', 'student'] as const;

// Tipul Role este uniunea valorilor din lista: 'secretariat' | 'profesor' | 'student'
export type Role = (typeof ROLES)[number];

// Verificarea unui text venit din baza de date (tipul din Prisma este string)
export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}
