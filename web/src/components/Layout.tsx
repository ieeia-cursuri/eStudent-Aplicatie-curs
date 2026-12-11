import { NavLink, Outlet } from 'react-router'
import { Header } from './Header.tsx'

// Cadrul comun al paginilor: antetul, meniul si locul (Outlet) in care apare pagina curenta
export function Layout() {
  return (
    <>
      <Header subtitle="Gestiunea studenților și a notelor" />
      <nav className="meniu">
        {/* NavLink primeste clasa "active" cand adresa curenta este a lui */}
        <NavLink to="/" end>
          Acasă
        </NavLink>
        <NavLink to="/studenti">Studenți</NavLink>
        <NavLink to="/inscrieri">Înscrieri</NavLink>
        <NavLink to="/catalog">Catalog</NavLink>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  )
}
