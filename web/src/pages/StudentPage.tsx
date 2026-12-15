import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { deleteStudent, getJson, type StudentDetail } from '../api.ts'
import { useAuth } from '../auth-context.ts'
import { EnrollmentCard } from '../components/EnrollmentCard.tsx'
import { ResendConfirmation } from '../components/ResendConfirmation.tsx'
import { StudentInfo } from '../components/StudentInfo.tsx'
import { hasRole } from '../roles.ts'

// Fisa studentului: /studenti/:id. Pagina este compusa din componente mai mici.
export function StudentPage() {
  // parametrul de ruta ":id" din adresa /studenti/8
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()

  // citirea: useQuery, cu cheia ['student', id]
  const { data: student, error } = useQuery({
    queryKey: ['student', id],
    queryFn: () => getJson<StudentDetail>(`/api/studenti/${id}`),
  })

  // modificarea datelor pe server: useMutation
  const removal = useMutation({
    mutationFn: () => deleteStudent(Number(id)),
    onSuccess: () => {
      // datele din cache despre studenti nu mai sunt actuale: listele se vor cere din nou
      queryClient.invalidateQueries({ queryKey: ['studenti'] })
      queryClient.removeQueries({ queryKey: ['student', id] })
      navigate('/studenti')
    },
  })

  function onDelete() {
    if (!student) return
    // fereastra de confirmare a browserului: true = OK, false = Cancel
    if (window.confirm(`Ștergeți studentul ${student.nume_student} ${student.prenume_student}?`)) {
      removal.mutate()
    }
  }

  return (
    <>
      <p className="inapoi">
        <Link to="/studenti">‹ Lista studenților</Link>
      </p>
      {/* afisarea conditionata: eroare, incarcare sau fisa */}
      {error && <p className="eroare">Nu pot încărca fișa: {error.message}</p>}
      {!student && !error && <p className="info">Se încarcă fișa studentului...</p>}
      {student && (
        <>
          <div className="titlu-pagina">
            <h1>
              {student.nume_student} {student.prenume_student}
            </h1>
            {/* capitolul 10: doar secretariatul modifica sau sterge studenti */}
            {hasRole(user, 'secretariat') && (
              <div className="butoane">
                <Link className="buton secundar" to={`/studenti/${student.pk_student}/modifica`}>
                  Modifică datele
                </Link>
                <button className="pericol" onClick={onDelete} disabled={removal.isPending}>
                  Șterge studentul
                </button>
              </div>
            )}
          </div>
          {removal.error && (
            <p className="eroare" role="alert">
              {removal.error.message}
            </p>
          )}
          <StudentInfo student={student} />
          {/* capitolul 12: adresa neconfirmata -> secretariatul poate retrimite mailul */}
          {hasRole(user, 'secretariat') && student.email && !student.email_confirmat_la && (
            <ResendConfirmation studentId={student.pk_student} />
          )}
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
