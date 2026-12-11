import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FacultyStructure } from '../src/components/FacultyStructure.tsx'
import { mockFetch } from './fetch-mock.ts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// date de test, cu forma raspunsurilor reale ale serverului
const domenii = [
  { pk_domeniu: 1, cod_domeniu: 'IE', descriere_domeniu: 'Inginerie electrică' },
  { pk_domeniu: 2, cod_domeniu: 'CTI', descriere_domeniu: 'Calculatoare' },
]
const specializari = [
  { pk_specializare: 1, cod_specializare: 'IAD', descriere_specializare: 'Instrumentație', pk_domeniu: 1, activ: 'D' },
  { pk_specializare: 2, cod_specializare: 'IAIE', descriere_specializare: 'Informatică', pk_domeniu: 2, activ: 'D' },
]
const grupe = [
  { pk_grupa: 1, cod_grupa: '6301', descriere_grupa: null, pk_specializare: 2, pk_an_studiu: 3 },
  { pk_grupa: 2, cod_grupa: '6302', descriere_grupa: null, pk_specializare: 1, pk_an_studiu: 3 },
  { pk_grupa: 5, cod_grupa: '6403', descriere_grupa: null, pk_specializare: 1, pk_an_studiu: 4 },
]

describe('structura facultatii', () => {
  it('arata mesajul de incarcare, apoi domeniile, specializarile si grupele', async () => {
    const f = mockFetch({ '/api/domenii': domenii, '/api/specializari': specializari, '/api/grupe': grupe })
    render(<FacultyStructure />)
    expect(screen.getByText(/Se încarcă/)).toBeTruthy()

    // findBy... asteapta pana apare elementul (raspunsurile sosesc asincron)
    expect(await screen.findByRole('heading', { name: /IE/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /CTI/ })).toBeTruthy()
    expect(screen.getByText('6403')).toBeTruthy()
    expect(f).toHaveBeenCalledTimes(3)

    // grupele apar sub specializarea lor: IAD are 6302 si 6403
    const iad = screen.getByText('IAD').closest('li')!
    expect(iad.textContent).toContain('6302')
    expect(iad.textContent).toContain('6403')
    expect(iad.textContent).not.toContain('6301')
  })

  it('arata un mesaj de eroare cand serverul nu raspunde corect', async () => {
    mockFetch({}) // toate adresele dau 404
    render(<FacultyStructure />)
    expect(await screen.findByText(/Nu pot încărca datele/)).toBeTruthy()
  })
})
