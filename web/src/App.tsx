import type { ServerStatus } from "@estudent/shared";
import { Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { StudentsPage } from "./pages/StudentsPage";
import { NotFoundPage } from "./pages/NotFoundPage";

interface AppProps {
  status: ServerStatus | null // raspunsul serverului la GET /api/stare (din main.tsx)
}

function App({ status }: AppProps) {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage status={status} />} />
        <Route path="studenti" element={<StudentsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
