interface CardProps {
  title: string
  description: string
  available?: boolean // optional: lipsa inseamna false
}

// Un card de pe pagina de start: o sectiune a aplicatiei
export function Card({ title, description, available = false }: CardProps) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <p>{description}</p>
      {/* eticheta apare doar pentru sectiunile care nu exista inca */}
      {!available && <span className="eticheta">în curând</span>}
    </section>
  )
}
