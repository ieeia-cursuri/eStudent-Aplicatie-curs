import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { ApiError, createStudent, getJson, updateStudent, type Student, type StudentInput } from '../api.ts'
import { StudentForm } from '../components/StudentForm.tsx'
import { EMPTY, toFormValues } from '../student-form-values.ts'

// Pagina „Student nou” (/studenti/nou) si „Modifica” (/studenti/:id/modifica)
export function StudentFormPage() {
  const { id } = useParams() // lipseste la „Student nou”
  const editing = id !== undefined
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // la modificare: datele actuale ale studentului (aceeasi cheie ca fisa: vin din cache, daca exista)
  const { data: student, error: loadError } = useQuery({
    queryKey: ['student', id],
    queryFn: () => getJson<Student>(`/api/studenti/${id}`),
    enabled: editing, // la „Student nou” nu cerem nimic
  })

  const save = useMutation({
    mutationFn: (data: StudentInput) => (editing ? updateStudent(Number(id), data) : createStudent(data)),
    onSuccess: (saved) => {
      // lista si fisa acestui student trebuie citite din nou de la server
      queryClient.invalidateQueries({ queryKey: ['studenti'] })
      queryClient.invalidateQueries({ queryKey: ['student', String(saved.pk_student)] })
      navigate(`/studenti/${saved.pk_student}`)
    },
  })

  // mesajele de eroare ale salvarii: lista trimisa de server sau mesajul exceptiei
  const errors = save.error ? (save.error instanceof ApiError ? save.error.messages : [save.error.message]) : []

  return (
    <>
      <h1>{editing ? 'Modifică datele studentului' : 'Student nou'}</h1>
      {loadError && <p className="eroare">Nu pot încărca datele: {loadError.message}</p>}
      {editing && !student && !loadError && <p className="info">Se încarcă datele studentului...</p>}
      {/* formularul apare cand stim valorile initiale */}
      {(!editing || student) && (
        <StudentForm
          initialValues={student ? toFormValues(student) : EMPTY}
          saving={save.isPending}
          errors={errors}
          onSave={(data) => save.mutate(data)}
          onCancel={() => navigate(-1)}
        />
      )}
    </>
  )
}
