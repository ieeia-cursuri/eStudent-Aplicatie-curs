import type { CatalogRow } from '../api.ts'
import { isValidGrade } from '../grades.ts'

interface GradesTableProps {
  rows: CatalogRow[]
  edits: Map<number, string> // notele schimbate, dupa pk_student_grupa
  onChange: (pkStudentGroup: number, value: string) => void
  readOnly?: boolean // capitolul 10: catalogul vazut de secretariat, fara modificari
}

// Tabelul editabil al catalogului: cate un camp pentru nota fiecarui student
export function GradesTable({ rows, edits, onChange, readOnly = false }: GradesTableProps) {
  return (
    <table className="tabel catalog">
      <thead>
        <tr>
          <th>Nr.</th>
          <th>Nume și prenume</th>
          <th>Nota</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const edited = edits.get(r.pk_student_grupa)
          // valoarea afisata: cea schimbata, daca exista, altfel nota din baza de date
          const value = edited ?? (r.nota === null ? '' : String(r.nota))
          const classes = [edited !== undefined ? 'modificat' : '', isValidGrade(value) ? '' : 'invalid'].join(' ').trim()
          return (
            <tr key={r.pk_student_grupa} className={classes || undefined}>
              <td className="slab">{i + 1}</td>
              <td>
                {r.nume_student} {r.prenume_student}
              </td>
              <td>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={value}
                  readOnly={readOnly}
                  aria-label={`Nota ${r.nume_student} ${r.prenume_student}`}
                  onChange={(e) => onChange(r.pk_student_grupa, e.target.value)}
                />
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
