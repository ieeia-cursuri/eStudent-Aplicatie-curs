// Proprietatile (props) primite de antet de la componenta parinte
interface HeaderProps {
  subtitle: string
}

// Antetul aplicatiei: sigla, numele si un subtitlu
export function Header({ subtitle }: HeaderProps) {
  return (
    <header className="antet">
      <div className="sigla">e</div>
      <div>
        <div className="titlu">eStudent</div>
        <div className="subtitlu">{subtitle}</div>
      </div>
    </header>
  )
}
