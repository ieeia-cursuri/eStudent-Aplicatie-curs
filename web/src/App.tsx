import type { ServerStatus } from '@estudent/shared'
import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout.tsx'
import { CatalogPage } from './pages/CatalogPage.tsx'
import { EnrolmentsPage } from './pages/EnrolmentsPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { NotFoundPage } from './pages/NotFoundPage.tsx'
import { StudentFormPage } from './pages/StudentFormPage.tsx'
import { StudentPage } from './pages/StudentPage.tsx'
import { StudentsPage } from './pages/StudentsPage.tsx'

interface AppProps {
  status: ServerStatus | null // raspunsul serverului la GET /api/stare (din main.tsx)
}

// Componenta principala: tabelul rutelor aplicatiei.
// Toate paginile sunt desenate in interiorul Layout (antet + meniu), in locul lui <Outlet />.
function App({ status }: AppProps) {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage status={status} />} />
        <Route path="studenti" element={<StudentsPage />} />
        <Route path="studenti/nou" element={<StudentFormPage />} />
        <Route path="studenti/:id" element={<StudentPage />} />
        <Route path="studenti/:id/modifica" element={<StudentFormPage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="inscrieri" element={<EnrolmentsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
