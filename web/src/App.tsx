import type { ServerStatus } from '@estudent/shared'
import { Route, Routes } from 'react-router'
import { Layout } from './components/Layout.tsx'
import { RequireAuth } from './components/RequireAuth.tsx'
import { CatalogPage } from './pages/CatalogPage.tsx'
import { ConfirmEmailPage } from './pages/ConfirmEmailPage.tsx'
import { EnrolmentsPage } from './pages/EnrolmentsPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { MyRecordPage } from './pages/MyRecordPage.tsx'
import { NotFoundPage } from './pages/NotFoundPage.tsx'
import { ReportsPage } from './pages/ReportsPage.tsx'
import { StudentFormPage } from './pages/StudentFormPage.tsx'
import { StudentPage } from './pages/StudentPage.tsx'
import { StudentsPage } from './pages/StudentsPage.tsx'

interface AppProps {
  status: ServerStatus | null // raspunsul serverului la GET /api/stare (din main.tsx)
}

// Componenta principala: tabelul rutelor aplicatiei.
// Toate paginile sunt desenate in interiorul Layout (antet + meniu), in locul lui <Outlet />.
// Paginile din interiorul lui RequireAuth se vad doar dupa autentificare (capitolul 9).
function App({ status }: AppProps) {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="login" element={<LoginPage />} />
        {/* capitolul 12: pagina deschisa din mail; publica, studentul nu trebuie sa fie autentificat */}
        <Route path="confirmare-email" element={<ConfirmEmailPage />} />
        <Route element={<RequireAuth />}>
          <Route index element={<HomePage status={status} />} />
          {/* capitolul 10: paginile fiecarui rol (aceleasi reguli ca pe server) */}
          <Route element={<RequireAuth roles={['secretariat', 'profesor']} />}>
            <Route path="studenti" element={<StudentsPage />} />
            <Route path="studenti/:id" element={<StudentPage />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="rapoarte" element={<ReportsPage />} />
          </Route>
          <Route element={<RequireAuth roles={['secretariat']} />}>
            <Route path="studenti/nou" element={<StudentFormPage />} />
            <Route path="studenti/:id/modifica" element={<StudentFormPage />} />
            <Route path="inscrieri" element={<EnrolmentsPage />} />
          </Route>
          <Route element={<RequireAuth roles={['student']} />}>
            <Route path="situatia-mea" element={<MyRecordPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
