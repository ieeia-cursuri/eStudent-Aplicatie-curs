import type { ServerStatus } from '@estudent/shared'
import { Card } from '../components/Card.tsx'
import { FacultyStructure } from '../components/FacultyStructure.tsx'
import { ServerStatusInfo } from '../components/ServerStatusInfo.tsx'

interface HomePageProps {
  status: ServerStatus | null // raspunsul serverului la GET /api/stare
}

// Pagina de start: cardurile sectiunilor si structura facultatii
export function HomePage({ status }: HomePageProps) {
  return (
    <>
      <h1>Bine ați venit!</h1>
      <p className="descriere">
        eStudent păstrează studenții, grupele, disciplinele și notele facultății.
      </p>
      <div className="carduri">
        <Card title="Structura facultății" description="Domenii, specializări și grupe." available />
        <Card title="Studenți" description="Lista studenților, căutare, fișa fiecărui student." to="/studenti" />
        <Card title="Înscrieri" description="Înscrierea studenților în grupe, pe ani universitari." to="/inscrieri" />
        <Card title="Catalog" description="Introducerea notelor pe grupe și discipline." to="/catalog" />
        <Card title="Rapoarte" description="Medii, promovabilitate, grafice." />
      </div>
      <h2 className="sectiune">Structura facultății</h2>
      <FacultyStructure />
      <ServerStatusInfo status={status} />
    </>
  )
}
