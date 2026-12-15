import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { getJson, type StudentDetail } from '../api.ts'
import { EnrollmentCard } from '../components/EnrollmentCard.tsx'
import { StudentInfo } from '../components/StudentInfo.tsx'

// Fisa studentului: /studenti/:id. Pagina este compusa din componente mai mici.
export function StudentPage() {
  // parametrul de ruta ":id" din adresa /studenti/8
  const { id } = useParams()
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false
    getJson<StudentDetail>(`/api/studenti/${id}`)
      .then((s) => {
        if (!ignore) setStudent(s)
      })
      .catch((e: Error) => {
        if (!ignore) setError(e.message)
      })
    return () => {
      ignore = true
    }
  }, [id])

  return (
    <>
      <p className="inapoi">
        <Link to="/studenti">‹ Lista studenților</Link>
      </p>
      {/* afisarea conditionata: eroare, incarcare sau fisa */}
      {error && <p className="eroare">Nu pot încărca fișa: {error}</p>}
      {!student && !error && <p className="info">Se încarcă fișa studentului...</p>}
      {student && (
        <>
          <div className="titlu-pagina">
            <h1>
              {student.nume_student} {student.prenume_student}
            </h1>
            <Link className="buton secundar" to={`/studenti/${student.pk_student}/modifica`}>
              Modifică datele
            </Link>
          </div>
          <StudentInfo student={student} />
          <h2 className="sectiune">Situația școlară</h2>
          {student.studenti_grupe.length === 0 && (
            <p className="info">Studentul nu a fost înscris în niciun an universitar.</p>
          )}
          {student.studenti_grupe.map((e) => (
            <EnrollmentCard key={e.pk_student_grupa} enrollment={e} />
          ))}
        </>
      )}
    </>
  )
}
