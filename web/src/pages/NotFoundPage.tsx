import { Link } from 'react-router'

// Pagina afisata pentru orice adresa necunoscuta (ruta "*")
export function NotFoundPage() {
  return (
    <>
      <h1>Pagina nu există</h1>
      <p className="descriere">
        Adresa cerută nu face parte din aplicație. <Link to="/">Înapoi la pagina de start</Link>
      </p>
    </>
  )
}
