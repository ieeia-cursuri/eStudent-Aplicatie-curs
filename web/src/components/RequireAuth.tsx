import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth-context.ts'
import { hasRole, ROLE_LABELS, type Role } from '../roles.ts'

interface RequireAuthProps {
  // capitolul 10: rolurile care pot vedea paginile; lipsa = orice utilizator autentificat
  roles?: readonly Role[]
}

// Ruta parinte pentru paginile protejate: fara utilizator autentificat, trimite la /login
// si tine minte pagina ceruta, ca dupa autentificare utilizatorul sa ajunga inapoi acolo.
export function RequireAuth({ roles }: RequireAuthProps) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  if (roles && !hasRole(user, ...roles)) {
    return (
      <>
        <h1>Acces interzis</h1>
        <p className="eroare">Contul dumneavoastră ({ROLE_LABELS[user.rol]}) nu are acces la această pagină.</p>
      </>
    )
  }
  return <Outlet />
}
