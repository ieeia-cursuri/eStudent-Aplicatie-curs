import { createContext, useContext } from 'react'
import type { AuthUser } from '@estudent/shared'

// Ce ofera contextul autentificarii oricarei componente din aplicatie
export interface AuthContextValue {
  user: AuthUser | null // null: nimeni nu este autentificat
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

// Contextul: un "canal" prin care o valoare ajunge la toate componentele din interiorul
// furnizorului (AuthProvider), fara sa fie trimisa prin props din parinte in copil.
export const AuthContext = createContext<AuthContextValue | null>(null)

// Hook-ul folosit de componente: const { user, logout } = useAuth()
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth se foloseste doar in interiorul lui <AuthProvider>')
  return value
}
