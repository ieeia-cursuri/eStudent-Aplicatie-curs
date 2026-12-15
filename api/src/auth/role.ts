import type { Role } from '@estudent/shared';

// Rolurile utilizatorilor (coloana utilizatori.rol, constrangerea ck_utilizatori_rol).
// Tipul Role vine din shared/: 'secretariat' | 'profesor' | 'student'. Un tip dispare la
// compilare, deci pentru verificarea la rulare (isRole) avem nevoie si de lista valorilor.
// "as const": elementele au tipurile literale, nu simplul tip string;
// "satisfies readonly Role[]": fiecare element trebuie sa fie un rol din tipul comun.
export const ROLES = ['secretariat', 'profesor', 'student'] as const satisfies readonly Role[];

export type { Role };

// Verificarea unui text venit din baza de date (tipul din Prisma este string)
export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}
