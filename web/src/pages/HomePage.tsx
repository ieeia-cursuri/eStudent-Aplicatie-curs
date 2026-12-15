import type { ServerStatus } from '@estudent/shared'
import { Card } from '../components/Card.tsx'
import { useAuth } from '../auth-context.ts'
import { FacultyStructure } from '../components/FacultyStructure.tsx'
import { ServerStatusInfo } from '../components/ServerStatusInfo.tsx'
import { hasRole } from '../roles.ts'

interface HomePageProps {
  status: ServerStatus | null // raspunsul serverului la GET /api/stare
}

// Pagina de start: cardurile sectiunilor si structura facultatii
export function HomePage({ status }: HomePageProps) {
  const { user } = useAuth()
  // capitolul 10: fiecare rol vede doar cardurile sectiunilor la care are acces
  const staff = hasRole(user, 'secretariat', 'profesor')
  return (
    <>
      <h1>Bine ați venit!</h1>
      <p className="descriere">eStudent păstrează studenții, grupele, disciplinele și notele facultății.</p>
      <div className="carduri">
        <Card title="Structura facultății" description="Domenii, specializări și grupe." available />
        {staff && (
          <Card title="Studenți" description="Lista studenților, căutare, fișa fiecărui student." to="/studenti" />
        )}
        {hasRole(user, 'secretariat') && (
          <Card title="Înscrieri" description="Înscrierea studenților în grupe, pe ani universitari." to="/inscrieri" />
        )}
        {staff && <Card title="Catalog" description="Introducerea notelor pe grupe și discipline." to="/catalog" />}
        {hasRole(user, 'student') && (
          <Card title="Situația mea" description="Notele, mediile și creditele mele." to="/situatia-mea" />
        )}
        {staff && <Card title="Rapoarte" description="Medii, promovabilitate, grafice." to="/rapoarte" />}
      </div>
      <h2 className="sectiune">Structura facultății</h2>
      <FacultyStructure />
      <ServerStatusInfo status={status} />
    </>
  )
}
