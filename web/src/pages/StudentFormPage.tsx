import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { createStudent, getJson, updateStudent, type Student, type StudentInput } from '../api.ts'

// Valorile din campurile formularului: intr-un <input> totul este text
interface FormValues {
  nume_student: string
  prenume_student: string
  nr_matricol: string
  data_nasterii: string
  email: string
}

const EMPTY: FormValues = { nume_student: '', prenume_student: '', nr_matricol: '', data_nasterii: '', email: '' }

// Formularul „Student nou” (/studenti/nou) si „Modifica” (/studenti/:id/modifica)
export function StudentFormPage() {
  const { id } = useParams() // lipseste la „Student nou”
  const editing = id !== undefined
  const navigate = useNavigate()

  const [values, setValues] = useState<FormValues>(EMPTY)
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  // la modificare: completam formularul cu datele actuale ale studentului
  useEffect(() => {
    if (!editing) return
    let ignore = false
    getJson<Student>(`/api/studenti/${id}`)
      .then((s) => {
        if (!ignore) setValues(toFormValues(s))
      })
      .catch((e: Error) => {
        if (!ignore) setErrors([e.message])
      })
    return () => {
      ignore = true
    }
  }, [editing, id])

  // un singur handler pentru toate campurile: name-ul campului spune ce valoare se schimba
  function onChange(e: ChangeEvent<HTMLInputElement>) {
    setValues({ ...values, [e.target.name]: e.target.value })
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    setErrors([])
    try {
      const data = toStudentInput(values)
      const saved = editing ? await updateStudent(Number(id), data) : await createStudent(data)
      navigate(`/studenti/${saved.pk_student}`) // dupa salvare: fisa studentului
    } catch (err) {
      // mesajele serverului, cate unul pe linie
      setErrors(err instanceof Error ? err.message.split('\n') : [String(err)])
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <h1>{editing ? 'Modifică datele studentului' : 'Student nou'}</h1>
      {errors.length > 0 && (
        <ul className="eroare" role="alert">
          {errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {/* noValidate: regulile sunt verificate de server, intr-un singur loc */}
      <form className="formular" onSubmit={onSubmit} noValidate>
        <label>
          Nume *
          <input name="nume_student" value={values.nume_student} onChange={onChange} />
        </label>
        <label>
          Prenume *
          <input name="prenume_student" value={values.prenume_student} onChange={onChange} />
        </label>
        <label>
          Număr matricol
          <input name="nr_matricol" type="number" value={values.nr_matricol} onChange={onChange} />
        </label>
        <label>
          Data nașterii
          <input name="data_nasterii" type="date" value={values.data_nasterii} onChange={onChange} />
        </label>
        <label>
          Email
          <input name="email" type="email" value={values.email} onChange={onChange} />
        </label>
        <div className="butoane">
          <button type="submit" disabled={saving}>
            {saving ? 'Se salvează...' : 'Salvează'}
          </button>
          <button type="button" className="secundar" onClick={() => navigate(-1)}>
            Renunță
          </button>
        </div>
      </form>
    </>
  )
}

// Student (de la server) -> valorile campurilor
function toFormValues(s: Student): FormValues {
  return {
    nume_student: s.nume_student,
    prenume_student: s.prenume_student,
    nr_matricol: s.nr_matricol === null ? '' : String(s.nr_matricol),
    data_nasterii: s.data_nasterii?.slice(0, 10) ?? '', // "2004-03-12T00:00:00.000Z" -> "2004-03-12"
    email: s.email ?? '',
  }
}

// Valorile campurilor -> datele trimise serverului. Un camp optional gol devine null.
function toStudentInput(v: FormValues): StudentInput {
  return {
    nume_student: v.nume_student.trim(),
    prenume_student: v.prenume_student.trim(),
    nr_matricol: v.nr_matricol === '' ? null : Number(v.nr_matricol),
    data_nasterii: v.data_nasterii || null,
    email: v.email.trim() || null,
  }
}
