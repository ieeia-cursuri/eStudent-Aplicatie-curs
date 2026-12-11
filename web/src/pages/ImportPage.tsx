import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ApiError, importStudents } from '../api.ts'
import { saveFile } from '../save-file.ts'

// Antetul si un exemplu de linie: acelasi format cu cel verificat de server
const HEADER = 'nume_student;prenume_student;nr_matricol;data_nasterii;email'
const EXAMPLE = 'Popa;Ana;1101;2006-04-12;ana.popa@student.exemplu.ro'

// Importul studentilor dintr-un fisier CSV (capitolul 12). Doar secretariatul.
export function ImportPage() {
  const queryClient = useQueryClient()
  // useRef: o referinta la elementul <input> din pagina, ca sa-l putem goli dupa import
  // (valoarea unui camp de fisier nu se poate controla prin stare, ca la celelalte campuri)
  const fileInput = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)

  const upload = useMutation({
    mutationFn: importStudents,
    onSuccess: () => {
      setFile(null)
      if (fileInput.current) fileInput.current.value = '' // campul nu mai arata fisierul trimis
      queryClient.invalidateQueries({ queryKey: ['studenti'] })
    },
  })

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (file) upload.mutate(file)
  }

  // un fisier model, construit chiar in browser: un Blob din text, salvat ca descarcare
  function downloadTemplate() {
    saveFile(new Blob([`${HEADER}\r\n${EXAMPLE}\r\n`], { type: 'text/csv' }), 'model-studenti.csv')
  }

  const messages = upload.error instanceof ApiError ? upload.error.messages : [upload.error?.message]

  return (
    <>
      <p className="inapoi">
        <Link to="/studenti">← Studenții</Link>
      </p>
      <h1>Import studenți</h1>
      <p className="info">
        Un fișier CSV (separat prin <code>;</code>, salvat cu codificarea UTF-8), cu un student pe linie. Prima
        linie este antetul:
        <br />
        <code>{HEADER}</code>
        <br />
        Se adaugă toți studenții din fișier sau, dacă o linie are o greșeală, niciunul.{' '}
        <button type="button" className="legatura" onClick={downloadTemplate}>
          Descarcă un model
        </button>
      </p>
      <form className="formular" onSubmit={onSubmit}>
        <label>
          Fișierul CSV
          <input
            ref={fileInput}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null) // lista fisierelor alese; aici, cel mult unul
              upload.reset()
            }}
          />
        </label>
        {file && (
          <p className="comenzi">
            {file.name} · {(file.size / 1024).toFixed(1)} KB
          </p>
        )}
        <div className="butoane">
          <button type="submit" disabled={!file || upload.isPending}>
            {upload.isPending ? 'Se importă...' : 'Importă'}
          </button>
        </div>
      </form>
      {upload.isError && (
        <ul className="eroare" role="alert">
          {messages.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}
      {upload.data && (
        <p className="succes" role="status">
          Au fost adăugați {upload.data.importati} studenți. <Link to="/studenti">Vezi lista studenților</Link>
        </p>
      )}
    </>
  )
}
