import { Card } from './components/Card.tsx'
import { FacultyStructure } from './components/FacultyStructure.tsx'
import { Header } from './components/Header.tsx'

// Componenta principala: pagina de start a aplicatiei
function App() {
  return (
    <>
      <Header subtitle="Gestiunea studenților și a notelor" />
      <main>
        <h1>Bine ați venit!</h1>
        <p className="descriere">
          eStudent păstrează studenții, grupele, disciplinele și notele facultății.
        </p>
        <div className="carduri">
          <Card title="Structura facultății" description="Domenii, specializări și grupe." available />
          <Card title="Studenți" description="Lista studenților, căutare, fișa fiecărui student." />
          <Card title="Catalog" description="Introducerea notelor pe grupe și discipline." />
          <Card title="Rapoarte" description="Medii, promovabilitate, grafice." />
        </div>
        <h2 className="sectiune">Structura facultății</h2>
        <FacultyStructure />
        <p className="subsol">
          Verificați serverul: <a href="/api/stare">/api/stare</a>
        </p>
      </main>
    </>
  )
}

export default App
