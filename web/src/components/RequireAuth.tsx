import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth-context.ts'

// Ruta parinte pentru paginile protejate: fara utilizator autentificat, trimite la /login
// si tine minte pagina ceruta, ca dupa autentificare utilizatorul sa ajunga inapoi acolo.
export function RequireAuth() {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}
