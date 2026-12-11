import { useQuery } from '@tanstack/react-query'
import { getJson, type StudentDetail } from '../api.ts'
import { EnrollmentCard } from '../components/EnrollmentCard.tsx'
import { StudentInfo } from '../components/StudentInfo.tsx'

// "Situatia mea" (capitolul 10): studentul autentificat isi vede fisa, fara butoane de modificare.
// Refoloseste componentele fisei din capitolul 4.
export function MyRecordPage() {
  const { data: student, error } = useQuery({
    queryKey: ['student', 'eu'],
    queryFn: () => getJson<StudentDetail>('/api/situatia-mea'),
  })

  return (
    <>
      <h1>Situația mea</h1>
      {error && <p className="eroare">Nu pot încărca situația: {error.message}</p>}
      {!student && !error && <p className="info">Se încarcă situația școlară...</p>}
      {student && (
        <>
          <StudentInfo student={student} />
          <h2 className="sectiune">Situația școlară</h2>
          {student.studenti_grupe.length === 0 && <p className="info">Nu ați fost înscris în niciun an universitar.</p>}
          {student.studenti_grupe.map((e) => (
            <EnrollmentCard key={e.pk_student_grupa} enrollment={e} />
          ))}
        </>
      )}
    </>
  )
}
