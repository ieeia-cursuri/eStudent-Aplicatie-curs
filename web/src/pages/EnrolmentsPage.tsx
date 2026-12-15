import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { getJson, type AcademicYear, type EnrolledStudent, type Group } from '../api.ts'
import { EnrolDialog } from '../components/EnrolDialog.tsx'

// Inscrierile: secretariatul alege anul universitar si grupa, vede studentii inscrisi
// si inscrie alti studenti, alesi intr-o fereastra de dialog.
// Alegerile stau in adresa: /inscrieri?an=3&grupa=3
export function EnrolmentsPage() {
  const [params, setParams] = useSearchParams()
  const year = Number(params.get('an')) || null
  const group = Number(params.get('grupa')) || null
  const [dialogOpen, setDialogOpen] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const years = useQuery({
    queryKey: ['ani-universitari'],
    queryFn: () => getJson<AcademicYear[]>('/api/ani-universitari'),
  })
  const groups = useQuery({ queryKey: ['grupe'], queryFn: () => getJson<Group[]>('/api/grupe') })
  const enrolled = useQuery({
    queryKey: ['inscrieri', group, year],
    queryFn: () => getJson<EnrolledStudent[]>(`/api/inscrieri?grupa=${group}&an=${year}`),
    enabled: group !== null && year !== null,
  })
  const yearCode = years.data?.find((y) => y.pk_an_universitar === year)?.cod_an_universitar
  const groupCode = groups.data?.find((g) => g.pk_grupa === group)?.cod_grupa

  function choose(name: 'an' | 'grupa', value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next)
    setMessage(null)
  }

  return (
    <>
      <h1>Înscrieri</h1>
      <div className="alegeri">
        <label>
          Anul universitar
          <select value={year ?? ''} onChange={(e) => choose('an', e.target.value)}>
            <option value="">Alegeți anul</option>
            {years.data?.map((y) => (
              <option key={y.pk_an_universitar} value={y.pk_an_universitar}>
                {y.cod_an_universitar}
              </option>
            ))}
          </select>
        </label>
        <label>
          Grupa
          <select value={group ?? ''} onChange={(e) => choose('grupa', e.target.value)}>
            <option value="">Alegeți grupa</option>
            {groups.data?.map((g) => (
              <option key={g.pk_grupa} value={g.pk_grupa}>
                {g.cod_grupa}
              </option>
            ))}
          </select>
        </label>
      </div>

      {message && (
        <p className="succes" role="status">
          {message}
        </p>
      )}
      {enrolled.error && <p className="eroare">Nu pot încărca înscrierile: {enrolled.error.message}</p>}
      {enrolled.data && group && year && groupCode && yearCode && (
        <>
          <div className="titlu-pagina">
            <h2>
              Grupa {groupCode}, {yearCode}: {enrolled.data.length} studenți
            </h2>
            <div className="butoane">
              <button type="button" onClick={() => setDialogOpen(true)}>
                Înscrie studenți...
              </button>
            </div>
          </div>
          {enrolled.data.length === 0 ? (
            <p className="info">Niciun student înscris.</p>
          ) : (
            <table className="tabel">
              <thead>
                <tr>
                  <th>Nr.</th>
                  <th>Nume și prenume</th>
                </tr>
              </thead>
              <tbody>
                {enrolled.data.map((s, i) => (
                  <tr key={s.pk_student_grupa}>
                    <td>{i + 1}</td>
                    <td>
                      <Link to={`/studenti/${s.pk_student}`}>
                        {s.nume_student} {s.prenume_student}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {/* fereastra exista doar cat timp este deschisa; la fiecare deschidere, bifele pornesc de la zero */}
          {dialogOpen && (
            <EnrolDialog
              group={group}
              groupCode={groupCode}
              year={year}
              yearCode={yearCode}
              onClose={() => setDialogOpen(false)}
              onEnrolled={(count) => {
                setDialogOpen(false)
                setMessage(`S-au înscris ${count} studenți în grupa ${groupCode}.`)
              }}
            />
          )}
        </>
      )}
    </>
  )
}
