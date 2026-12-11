import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../auth-context.ts'
import { hasRole } from '../roles.ts'
import { getJson, type Page, type StudentRow } from '../api.ts'

const PER_PAGE = 10 // cati studenti afisam pe o pagina

// Lista studentilor, cu cautare dupa nume si paginare.
// Textul cautat si numarul paginii stau in adresa: /studenti?cautare=pop&pagina=2
export function StudentsPage() {
  const [params, setParams] = useSearchParams()
  const { user } = useAuth()
  const search = params.get('cautare') ?? '' // ?? = valoarea din dreapta, daca lipseste parametrul
  const page = Number(params.get('pagina') ?? '1') || 1

  // useQuery cere pagina de la server si o pastreaza in cache, sub cheia ['studenti', search, page].
  // Cand cheia se schimba (alta cautare sau alta pagina), cererea porneste singura.
  const { data, error } = useQuery({
    queryKey: ['studenti', search, page],
    queryFn: () => {
      const query = new URLSearchParams({ cautare: search, pagina: String(page), pe_pagina: String(PER_PAGE) })
      return getJson<Page<StudentRow>>(`/api/studenti?${query}`)
    },
    placeholderData: keepPreviousData, // pagina veche ramane afisata cat se incarca cea noua
  })

  // schimba parametrii din adresa; parametrii goi nu apar in adresa
  function changeParams(newSearch: string, newPage: number) {
    const next: Record<string, string> = {}
    if (newSearch) next.cautare = newSearch
    if (newPage > 1) next.pagina = String(newPage)
    setParams(next)
  }

  // la trimiterea formularului citim textul din campul "cautare" si revenim la pagina 1
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault() // fara reincarcarea paginii
    const text = new FormData(e.currentTarget).get('cautare')
    changeParams(String(text ?? '').trim(), 1)
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / PER_PAGE)) : 1

  return (
    <>
      <div className="titlu-pagina">
        <h1>Studenți</h1>
        {/* capitolul 10: doar secretariatul adauga studenti */}
        {hasRole(user, 'secretariat') && (
          <div className="butoane">
            {/* capitolul 12: importul dintr-un fisier CSV */}
            <Link className="buton secundar" to="/studenti/import">
              Import CSV
            </Link>
            <Link className="buton" to="/studenti/nou">
              + Student nou
            </Link>
          </div>
        )}
      </div>
      <form className="cautare" role="search" onSubmit={onSubmit}>
        {/* key: campul se reface cand se schimba cautarea din adresa (de exemplu, din meniu) */}
        <input
          key={search}
          name="cautare"
          defaultValue={search}
          placeholder="Caută după nume sau prenume"
          aria-label="Caută după nume sau prenume"
        />
        <button type="submit">Caută</button>
        {search && (
          <button type="button" className="secundar" onClick={() => changeParams('', 1)}>
            Toți studenții
          </button>
        )}
      </form>

      {error && <p className="eroare">Nu pot încărca lista: {error.message}</p>}
      {!data && !error && <p className="info">Se încarcă lista studenților...</p>}

      {data && data.elemente.length === 0 && <p className="info">Niciun student nu corespunde căutării „{search}”.</p>}

      {data && data.elemente.length > 0 && (
        <>
          <table className="tabel">
            <thead>
              <tr>
                <th>Nr.</th>
                <th>Nume</th>
                <th>Prenume</th>
                <th>Nr. matricol</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {data.elemente.map((s, i) => (
                <tr key={s.pk_student}>
                  <td className="slab">{(page - 1) * PER_PAGE + i + 1}</td>
                  <td>
                    <Link to={`/studenti/${s.pk_student}`}>{s.nume_student}</Link>
                  </td>
                  <td>{s.prenume_student}</td>
                  <td>{s.nr_matricol ?? '–'}</td>
                  <td>{s.email ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="paginare">
            <button disabled={page <= 1} onClick={() => changeParams(search, page - 1)}>
              ‹ Înapoi
            </button>
            <span>
              Pagina {page} din {pages} · {data.total} studenți
            </span>
            <button disabled={page >= pages} onClick={() => changeParams(search, page + 1)}>
              Înainte ›
            </button>
          </div>
        </>
      )}
    </>
  )
}
