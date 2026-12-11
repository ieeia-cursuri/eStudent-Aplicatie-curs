// Proprietatile (props) primite de antet de la componenta parinte
interface HeaderProps {
  subtitle: string
}

// Antetul aplicatiei: sigla, numele si un subtitlu
export function Header({ subtitle }: HeaderProps) {
  // capitolul 13: o variabila de mediu Vite, scrisa in cod la pornirea lui "npm run dev" sau la build
  const environment = import.meta.env.VITE_MEDIU
  return (
    <header className="antet">
      <div className="sigla">e</div>
      <div>
        <div className="titlu">eStudent</div>
        <div className="subtitlu">{subtitle}</div>
      </div>
      {environment && <span className="mediu">{environment}</span>}
    </header>
  )
}
