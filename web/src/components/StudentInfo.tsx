import type { StudentDetail } from '../api.ts'
import { formatDate } from '../format.ts'

// Datele personale ale studentului
export function StudentInfo({ student }: { student: StudentDetail }) {
  // ultima inscriere (anul cel mai recent); ?. = undefined daca lista este goala
  const last = student.studenti_grupe.at(-1)
  return (
    <dl className="date-student">
      <dt>Număr matricol</dt>
      <dd>{student.nr_matricol ?? '–'}</dd>
      <dt>Data nașterii</dt>
      <dd>{formatDate(student.data_nasterii)}</dd>
      <dt>Email</dt>
      <dd>
        {student.email ?? '–'}
        {/* capitolul 12: starea adresei; titlul (tooltip) arata data confirmarii */}
        {student.email &&
          (student.email_confirmat_la ? (
            <span className="stare-email confirmat" title={`confirmată la ${formatDate(student.email_confirmat_la)}`}>
              confirmat
            </span>
          ) : (
            <span className="stare-email neconfirmat">neconfirmat</span>
          ))}
      </dd>
      <dt>Grupa (ultimul an)</dt>
      <dd>{last?.grupe.cod_grupa ?? 'neînscris'}</dd>
    </dl>
  )
}
