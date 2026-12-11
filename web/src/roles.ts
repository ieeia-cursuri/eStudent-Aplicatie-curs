import type { AuthUser } from './session.ts'

// Rolurile utilizatorilor (capitolul 10), aceleasi ca pe server.
// "as const": tipurile elementelor sunt literalele 'secretariat' | 'profesor' | 'student'.
export const ROLES = ['secretariat', 'profesor', 'student'] as const

// Uniunea valorilor din lista: 'secretariat' | 'profesor' | 'student'
export type Role = (typeof ROLES)[number]

// Numele afisate. Record<Role, string> cere cate o valoare pentru FIECARE rol:
// un rol nou, adaugat in ROLES, da eroare de compilare aici pana primeste numele lui.
export const ROLE_LABELS: Record<Role, string> = {
  secretariat: 'Secretariat',
  profesor: 'Profesor',
  student: 'Student',
}

// Are utilizatorul unul dintre rolurile date?
export function hasRole(user: AuthUser | null, ...roles: readonly Role[]): boolean {
  return user !== null && roles.includes(user.rol)
}
