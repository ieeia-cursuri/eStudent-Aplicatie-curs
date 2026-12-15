import type { AuthUser, Role } from '@estudent/shared'

// Rolurile utilizatorilor (capitolul 10). Tipul Role vine din shared/, acelasi ca pe server.
// Lista ROLES este o valoare (o foloseste meniul), deci sta aici, nu in shared/.
// "satisfies readonly Role[]": fiecare element trebuie sa fie un rol din tipul comun.
export const ROLES = ['secretariat', 'profesor', 'student'] as const satisfies readonly Role[]

export type { Role }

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
