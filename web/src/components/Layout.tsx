import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth-context.ts'
import { hasRole, ROLE_LABELS, ROLES, type Role } from '../roles.ts'
import { Header } from './Header.tsx'

// Meniul: fiecare legatura, cu rolurile care o vad (capitolul 10)
const MENU: { to: string; label: string; roles: readonly Role[] }[] = [
  { to: '/', label: 'Acasă', roles: ROLES },
  { to: '/studenti', label: 'Studenți', roles: ['secretariat', 'profesor'] },
  { to: '/inscrieri', label: 'Înscrieri', roles: ['secretariat'] },
  { to: '/catalog', label: 'Catalog', roles: ['secretariat', 'profesor'] },
  { to: '/rapoarte', label: 'Rapoarte', roles: ['secretariat', 'profesor'] },
  { to: '/situatia-mea', label: 'Situația mea', roles: ['student'] },
]

// Cadrul comun al paginilor: antetul, meniul si locul (Outlet) in care apare pagina curenta
export function Layout() {
  const { user, logout } = useAuth()
  return (
    <>
      <Header subtitle="Gestiunea studenților și a notelor" />
      <nav className="meniu">
        {/* meniul apare doar dupa autentificare (capitolul 9), cu legaturile rolului (capitolul 10) */}
        {user && (
          <>
            {/* NavLink primeste clasa "active" cand adresa curenta este a lui */}
            {MENU.filter((m) => hasRole(user, ...m.roles)).map((m) => (
              <NavLink key={m.to} to={m.to} end={m.to === '/'}>
                {m.label}
              </NavLink>
            ))}
            <span className="utilizator">
              {user.nume_complet} ({ROLE_LABELS[user.rol]})
              <button type="button" className="iesire" onClick={logout}>
                Ieșire
              </button>
            </span>
          </>
        )}
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  )
}
