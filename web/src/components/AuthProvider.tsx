import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setUnauthorizedHandler, signIn } from '../api.ts'
import { AuthContext } from '../auth-context.ts'
import type { Session } from '@estudent/shared'
import { clearSession, loadSession, saveSession } from '../session.ts'

// Tine sesiunea (in stare si in localStorage) si o ofera aplicatiei prin AuthContext
export function AuthProvider({ children }: { children: ReactNode }) {
  // la pornire: sesiunea ramasa din vizita anterioara, daca exista
  const [session, setSession] = useState<Session | null>(() => loadSession())
  const queryClient = useQueryClient()

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
    queryClient.clear() // datele vazute de utilizatorul vechi nu raman in cache
  }, [queryClient])

  const login = useCallback(async (username: string, password: string) => {
    const s = await signIn(username, password) // arunca ApiError (401) la o parola gresita
    saveSession(s)
    setSession(s)
  }, [])

  // un raspuns 401 de la server (token expirat) inchide sesiunea
  useEffect(() => setUnauthorizedHandler(logout), [logout])

  // useMemo: acelasi obiect cat timp nu se schimba nimic (componentele nu se redeseneaza degeaba)
  const value = useMemo(() => ({ user: session?.utilizator ?? null, login, logout }), [session, login, logout])
  return <AuthContext value={value}>{children}</AuthContext>
}
