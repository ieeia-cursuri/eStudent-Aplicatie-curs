import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { StudentInput } from '../api.ts'
import { toStudentInput, type FormValues } from '../student-form-values.ts'

interface StudentFormProps {
  initialValues: FormValues
  saving: boolean
  errors: string[]
  onSave: (data: StudentInput) => void
  onCancel: () => void
}

// Formularul cu datele unui student (controlat de stare). Nu stie nimic despre server:
// primeste valorile initiale si anunta pagina, prin onSave, ce trebuie salvat.
export function StudentForm({ initialValues, saving, errors, onSave, onCancel }: StudentFormProps) {
  const [values, setValues] = useState<FormValues>(initialValues)

  // un singur handler pentru toate campurile: name-ul campului spune ce valoare se schimba
  function onChange(e: ChangeEvent<HTMLInputElement>) {
    setValues({ ...values, [e.target.name]: e.target.value })
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSave(toStudentInput(values))
  }

  return (
    <>
      {errors.length > 0 && (
        <ul className="eroare" role="alert">
          {errors.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {/* noValidate: regulile sunt verificate de server, intr-un singur loc */}
      <form className="formular" onSubmit={onSubmit} noValidate>
        {/* capitolul 14: steluta se vede, dar nu face parte din numele campului (aria-hidden): un cititor
            de ecran spune "Nume, obligatoriu" (din atributul required), nu "Nume steluta" */}
        <label>
          <span>
            Nume <span aria-hidden="true">*</span>
          </span>
          <input name="nume_student" value={values.nume_student} onChange={onChange} required />
        </label>
        <label>
          <span>
            Prenume <span aria-hidden="true">*</span>
          </span>
          <input name="prenume_student" value={values.prenume_student} onChange={onChange} required />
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
          <button type="button" className="secundar" onClick={onCancel}>
            Renunță
          </button>
        </div>
      </form>
    </>
  )
}
