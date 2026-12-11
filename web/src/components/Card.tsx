import { Link } from 'react-router'

interface CardProps {
  title: string
  description: string
  available?: boolean // optional: lipsa inseamna false
  to?: string // optional: adresa paginii sectiunii; daca exista, titlul devine legatura
}

// Un card de pe pagina de start: o sectiune a aplicatiei
export function Card({ title, description, available = false, to }: CardProps) {
  const ready = available || to !== undefined
  return (
    <section className="card">
      <h2>{to ? <Link to={to}>{title}</Link> : title}</h2>
      <p>{description}</p>
      {/* eticheta apare doar pentru sectiunile care nu exista inca */}
      {!ready && <span className="eticheta">în curând</span>}
    </section>
  )
}
