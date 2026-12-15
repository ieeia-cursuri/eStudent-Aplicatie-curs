import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { saveGrades, type Catalog } from '../api.ts'
import { useAuth } from '../auth-context.ts'
import { isValidGrade, toGrade } from '../grades.ts'
import { hasRole } from '../roles.ts'
import { GradesTable } from './GradesTable.tsx'

interface CatalogEditorProps {
  catalog: Catalog
  group: number
  discipline: number
  year: number
}

// Azi, in forma AAAA-LL-ZZ (valoarea unui <input type="date">)
function today(): string {
  return new Date().toLocaleDateString('sv-SE') // formatul suedez este chiar AAAA-LL-ZZ
}

// Introducerea notelor pentru un catalog: tine minte notele schimbate si le salveaza.
export function CatalogEditor({ catalog, group, discipline, year }: CatalogEditorProps) {
  const queryClient = useQueryClient()
  // capitolul 10: doar profesorii dau note; ceilalti vad catalogul
  const canEdit = hasRole(useAuth().user, 'profesor')
  // doar notele schimbate de profesor: pk_student_grupa -> textul din camp
  const [edits, setEdits] = useState<Map<number, string>>(new Map())
  const [examDate, setExamDate] = useState(today())

  const save = useMutation({
    mutationFn: () =>
      saveGrades({
        grupa: group,
        disciplina: discipline,
        an: year,
        data_examen: examDate,
        note: [...edits].map(([pk_student_grupa, text]) => ({ pk_student_grupa, nota: toGrade(text) })),
      }),
    onSuccess: () => {
      setEdits(new Map())
      // catalogul si fisele studentilor (mediile) se schimba
      queryClient.invalidateQueries({ queryKey: ['catalog'] })
      queryClient.invalidateQueries({ queryKey: ['student'] })
    },
  })

  function onChange(pk: number, value: string) {
    const original = catalog.randuri.find((r) => r.pk_student_grupa === pk)?.nota
    const originalText = original == null ? '' : String(original)
    // un Map nou (starea nu se modifica pe loc); nota readusa la valoarea initiala nu mai e o schimbare
    const next = new Map(edits)
    if (value === originalText) next.delete(pk)
    else next.set(pk, value)
    setEdits(next)
    save.reset() // mesajul salvarii anterioare nu mai este actual
  }

  const invalid = [...edits.values()].some((v) => !isValidGrade(v))

  if (catalog.randuri.length === 0) {
    return (
      <p className="info">
        Niciun student nu este înscris în grupa {catalog.grupa} în {catalog.an_universitar}.
      </p>
    )
  }

  return (
    <>
      <h2 className="sectiune">
        {catalog.disciplina} · grupa {catalog.grupa} · {catalog.an_universitar}
      </h2>
      <GradesTable rows={catalog.randuri} edits={edits} onChange={onChange} readOnly={!canEdit} />
      {!canEdit && <p className="info">Doar profesorii pot modifica notele.</p>}
      {canEdit && (
        <div className="salvare">
          <label>
            Data examenului
            <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
          </label>
          <button onClick={() => save.mutate()} disabled={edits.size === 0 || invalid || save.isPending}>
            {save.isPending ? 'Se salvează...' : `Salvează notele (${edits.size})`}
          </button>
        </div>
      )}
      {invalid && <p className="eroare">Notele sunt numere întregi între 1 și 10 (sau câmp gol, fără notă).</p>}
      {save.error && (
        <p className="eroare" role="alert">
          {save.error.message}
        </p>
      )}
      {save.data && (
        <p className="succes" role="status">
          Salvat: {save.data.adaugate} note adăugate, {save.data.modificate} modificate, {save.data.sterse} șterse.
        </p>
      )}
    </>
  )
}
