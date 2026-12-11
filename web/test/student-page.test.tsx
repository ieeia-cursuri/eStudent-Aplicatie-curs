import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.tsx'
import { formatAverage, formatDate } from '../src/format.ts'
import { mockFetch } from './fetch-mock.ts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function renderAt(address: string) {
  return render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}

// o nota, cu forma raspunsului real al serverului
function grade(pk: number, name: string, credite: number, nota: number) {
  return {
    pk_nota: pk,
    nota,
    data_examen: '2025-01-20T00:00:00.000Z',
    discipline: { pk_disciplina: pk, cod_disciplina: 'X', denumire_disciplina: name, semestru: 1, credite, tip_disciplina: 'OB' },
  }
}
function enrollment(pk: number, an: string, note: ReturnType<typeof grade>[], media: number | null, credite: number) {
  return {
    pk_student_grupa: pk,
    ani_universitari: { cod_an_universitar: an },
    grupe: {
      pk_grupa: 1,
      cod_grupa: '6301',
      descriere_grupa: null,
      pk_specializare: 2,
      pk_an_studiu: 3,
      specializari: { cod_specializare: 'IAIE', descriere_specializare: null },
      ani_studiu: { cod_an_studiu: '3', descriere_an_studiu: 'Anul III' },
    },
    note,
    media_ponderata: media,
    credite_obtinute: credite,
  }
}
const student = {
  pk_student: 8,
  nume_student: 'Iacob',
  prenume_student: 'Adelina',
  nr_matricol: 1008,
  data_nasterii: '2004-11-05T00:00:00.000Z',
  email: null,
  studenti_grupe: [
    enrollment(6, '2024-2025', [grade(1, 'POO', 5, 10), grade(2, 'Rețele', 4, 9)], 9.56, 9),
    enrollment(23, '2025-2026', [grade(3, 'Baze de date', 5, 4)], 4, 0),
    enrollment(32, '2026-2027', [], null, 0),
  ],
}

describe('fisa studentului', () => {
  it('cere studentul din adresa si afiseaza datele lui', async () => {
    const f = mockFetch({ '/api/studenti/8': student })
    renderAt('/studenti/8')
    expect(await screen.findByRole('heading', { level: 1, name: 'Iacob Adelina' })).toBeTruthy()
    expect(f).toHaveBeenCalledWith('/api/studenti/8')
    expect(screen.getByText('05.11.2004')).toBeTruthy()
    expect(screen.getByText('1008')).toBeTruthy()
  })

  it('afiseaza fiecare an, cu notele si media ponderata', async () => {
    mockFetch({ '/api/studenti/8': student })
    renderAt('/studenti/8')
    expect(await screen.findByRole('heading', { level: 3, name: /2024-2025/ })).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
    expect(screen.getByText('9,56')).toBeTruthy()
    // doar nota 4 este marcata ca nepromovata
    const failed = document.querySelectorAll('td.nepromovat')
    expect(failed).toHaveLength(1)
    expect(failed[0].textContent).toBe('4')
    // anul fara note
    expect(screen.getByText('Nicio notă în acest an.')).toBeTruthy()
  })

  it('un student fara inscrieri', async () => {
    mockFetch({ '/api/studenti/6': { ...student, pk_student: 6, studenti_grupe: [] } })
    renderAt('/studenti/6')
    expect(await screen.findByText('Studentul nu a fost înscris în niciun an universitar.')).toBeTruthy()
    expect(screen.getByText('neînscris')).toBeTruthy()
  })

  it('un student inexistent: mesaj de eroare si legatura inapoi', async () => {
    mockFetch({})
    renderAt('/studenti/999')
    expect(await screen.findByText(/Nu pot încărca fișa/)).toBeTruthy()
    expect(screen.getByRole('link', { name: '‹ Lista studenților' }).getAttribute('href')).toBe('/studenti')
  })
})

describe('formatarea', () => {
  it('datele si mediile', () => {
    expect(formatDate('2004-03-12T00:00:00.000Z')).toBe('12.03.2004')
    expect(formatDate(null)).toBe('–')
    expect(formatAverage(9.5)).toBe('9,50')
    expect(formatAverage(null)).toBe('–')
  })
})
