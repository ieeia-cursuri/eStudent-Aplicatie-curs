import type { ServerStatus } from '@estudent/shared'

interface ServerStatusInfoProps {
  status: ServerStatus | null // null: serverul nu a raspuns
}

// Subsolul paginii de start: ce a raspuns serverul la GET /api/stare.
// Tipul ServerStatus vine din shared/, acelasi pe care il foloseste si serverul.
export function ServerStatusInfo({ status }: ServerStatusInfoProps) {
  if (status === null) {
    return (
      <p className="subsol">
        Serverul nu răspunde. Porniți-l cu <code>npm run start:dev -w api</code>.
      </p>
    )
  }
  // ora vine in format ISO 8601 (UTC); o afisam in ora locala a browserului
  const ora = new Date(status.ora).toLocaleTimeString('ro-RO')
  return (
    <p className="subsol">
      Serverul {status.aplicatie} {status.versiune} a răspuns la ora {ora} (
      <a href="/api/stare">/api/stare</a>).
    </p>
  )
}
