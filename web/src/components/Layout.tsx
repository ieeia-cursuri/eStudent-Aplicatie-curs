import { NavLink, Outlet } from 'react-router'
import { useAuth } from '../auth-context.ts'
import { Header } from './Header.tsx'

// Cadrul comun al paginilor: antetul, meniul si locul (Outlet) in care apare pagina curenta
export function Layout() {
  const { user, logout } = useAuth()
  return (
    <>
      <Header subtitle="Gestiunea studenților și a notelor" />
      <nav className="meniu">
        {/* meniul apare doar dupa autentificare (capitolul 9) */}
        {user && (
          <>
            {/* NavLink primeste clasa "active" cand adresa curenta este a lui */}
            <NavLink to="/" end>
              Acasă
            </NavLink>
            <NavLink to="/studenti">Studenți</NavLink>
            <NavLink to="/inscrieri">Înscrieri</NavLink>
            <NavLink to="/catalog">Catalog</NavLink>
            <span className="utilizator">
              {user.nume_complet} ({user.rol})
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
