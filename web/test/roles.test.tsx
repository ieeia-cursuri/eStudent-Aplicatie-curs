import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch } from './fetch-mock.ts'
import { PROFESOR, renderAt, STUDENT } from './render.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  localStorage.clear()
})

// legaturile din meniul principal
function menuLinks(): string[] {
  return screen
    .getAllByRole('link')
    .filter((l) => l.closest('nav'))
    .map((l) => l.textContent ?? '')
}

const andries = {
  pk_student: 1,
  nume_student: 'Andrieș',
  prenume_student: 'Ioana',
  nr_matricol: 1001,
  data_nasterii: null,
  email: 'ioana.andries@student.exemplu.ro',
  studenti_grupe: [],
}
const structure = { '/api/domenii': [], '/api/specializari': [], '/api/grupe': [] }

describe('interfata in functie de rol', () => {
  it('meniul secretariatului, al profesorului si al studentului', () => {
    mockFetch(structure)
    renderAt('/')
    expect(menuLinks()).toEqual(['Acasă', 'Studenți', 'Înscrieri', 'Catalog', 'Rapoarte'])
    cleanup()
    renderAt('/', PROFESOR)
    expect(menuLinks()).toEqual(['Acasă', 'Studenți', 'Catalog', 'Rapoarte'])
    cleanup()
    renderAt('/', STUDENT)
    expect(menuLinks()).toEqual(['Acasă', 'Situația mea'])
    expect(screen.getByText('Ioana Andrieș (Student)')).toBeTruthy()
  })

  it('studentul nu poate deschide lista studentilor', () => {
    mockFetch({})
    renderAt('/studenti', STUDENT)
    expect(screen.getByRole('heading', { name: 'Acces interzis' })).toBeTruthy()
    expect(screen.getByText('Contul dumneavoastră (Student) nu are acces la această pagină.')).toBeTruthy()
  })

  it('„Situația mea”: fisa studentului autentificat, fara butoane de modificare', async () => {
    const f = mockFetch({ '/api/situatia-mea': andries })
    renderAt('/situatia-mea', STUDENT)
    expect(await screen.findByText('ioana.andries@student.exemplu.ro')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Șterge studentul' })).toBeNull()
    expect(f).toHaveBeenCalledWith('/api/situatia-mea', expect.anything())
  })

  it('profesorul vede fisa unui student, fara „Modifică datele” si „Șterge studentul”', async () => {
    mockFetch({ '/api/studenti/1': andries })
    renderAt('/studenti/1', PROFESOR)
    expect(await screen.findByRole('heading', { name: 'Andrieș Ioana' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Modifică datele' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Șterge studentul' })).toBeNull()
  })

  it('secretariatul vede catalogul doar pentru citire', async () => {
    mockFetch({
      '/api/ani-universitari': [{ pk_an_universitar: 3, cod_an_universitar: '2026-2027' }],
      '/api/grupe': [{ pk_grupa: 5, cod_grupa: '6403', descriere_grupa: null, pk_specializare: 1, pk_an_studiu: 4 }],
      '/api/discipline?grupa=5': [],
      '/api/catalog?grupa=5&disciplina=7&an=3': {
        grupa: '6403',
        disciplina: 'Sisteme',
        an_universitar: '2026-2027',
        randuri: [
          {
            pk_student_grupa: 30,
            pk_student: 7,
            nume_student: 'Hogaș',
            prenume_student: 'Ionel',
            nota: 9,
            data_examen: null,
          },
        ],
      },
    })
    renderAt('/catalog?an=3&grupa=5&disciplina=7')
    expect(await screen.findByText('Doar profesorii pot modifica notele.')).toBeTruthy()
    expect((screen.getByLabelText('Nota Hogaș Ionel') as HTMLInputElement).readOnly).toBe(true)
    expect(screen.queryByRole('button', { name: /Salvează notele/ })).toBeNull()
  })
})
