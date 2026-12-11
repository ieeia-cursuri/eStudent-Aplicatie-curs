import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderAt } from './render.tsx'
import { mockFetch, Reply, sentBody } from './fetch-mock.ts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})


const saved = {
  pk_student: 21,
  nume_student: 'Popa',
  prenume_student: 'Irina',
  nr_matricol: 1021,
  data_nasterii: '2005-09-15T00:00:00.000Z',
  email: null,
}

// completeaza un camp al formularului, gasit dupa eticheta lui
function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

describe('formularul Student nou', () => {
  it('trimite datele cu POST, apoi deschide fisa studentului creat', async () => {
    const f = mockFetch({
      'POST /api/studenti': new Reply(201, saved),
      '/api/studenti/21': { ...saved, studenti_grupe: [] },
    })
    renderAt('/studenti/nou')
    fill(/^Nume/, ' Popa ')
    fill(/^Prenume/, 'Irina')
    fill(/Număr matricol/, '1021')
    fill(/Data nașterii/, '2005-09-15')
    fireEvent.click(screen.getByRole('button', { name: 'Salvează' }))

    // dupa salvare apare fisa (useNavigate a schimbat adresa)
    expect(await screen.findByRole('heading', { level: 1, name: 'Popa Irina' })).toBeTruthy()
    expect(f.mock.calls[0][1]?.method).toBe('POST')
    // spatiile sunt eliminate, numarul matricol este numar, emailul gol devine null
    expect(sentBody(f, 0)).toEqual({
      nume_student: 'Popa',
      prenume_student: 'Irina',
      nr_matricol: 1021,
      data_nasterii: '2005-09-15',
      email: null,
    })
  })

  it('afiseaza mesajele de eroare primite de la server', async () => {
    mockFetch({
      'POST /api/studenti': new Reply(400, {
        message: ['Numele este obligatoriu', 'Prenumele este obligatoriu'],
        error: 'Bad Request',
        statusCode: 400,
      }),
    })
    renderAt('/studenti/nou')
    fireEvent.click(screen.getByRole('button', { name: 'Salvează' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Numele este obligatoriu')
    expect(alert.querySelectorAll('li')).toHaveLength(2)
    // formularul ramane pe pagina, cu titlul lui
    expect(screen.getByRole('heading', { level: 1, name: 'Student nou' })).toBeTruthy()
  })
})

describe('formularul Modifica', () => {
  it('completeaza campurile cu datele actuale si trimite PATCH', async () => {
    const f = mockFetch({
      '/api/studenti/21': { ...saved, studenti_grupe: [] },
      'PATCH /api/studenti/21': { ...saved, email: 'irina.popa@student.exemplu.ro' },
    })
    renderAt('/studenti/21/modifica')
    expect(await screen.findByDisplayValue('Popa')).toBeTruthy()
    expect((screen.getByLabelText(/Data nașterii/) as HTMLInputElement).value).toBe('2005-09-15')

    fill(/Email/, 'irina.popa@student.exemplu.ro')
    fireEvent.click(screen.getByRole('button', { name: 'Salvează' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Popa Irina' })).toBeTruthy()
    expect(f.mock.calls[1][0]).toBe('/api/studenti/21')
    expect(f.mock.calls[1][1]?.method).toBe('PATCH')
    expect(sentBody(f, 1)).toMatchObject({ email: 'irina.popa@student.exemplu.ro', nr_matricol: 1021 })
  })

  it('fisa are legatura „Modifică datele”', async () => {
    mockFetch({ '/api/studenti/21': { ...saved, studenti_grupe: [] } })
    renderAt('/studenti/21')
    const link = await screen.findByRole('link', { name: 'Modifică datele' })
    expect(link.getAttribute('href')).toBe('/studenti/21/modifica')
  })
})

// Capitolul 14: accesibilitatea formularului. Numele accesibil al unui camp este cel citit de un
// cititor de ecran (si folosit de getByRole); steluta este ascunsa (aria-hidden), iar campurile
// obligatorii au atributul required.
describe('formularul este accesibil', () => {
  it('campurile obligatorii: numele fara steluta, cu required', () => {
    mockFetch({})
    renderAt('/studenti/nou')
    const nume = screen.getByRole('textbox', { name: 'Nume' }) as HTMLInputElement
    const prenume = screen.getByRole('textbox', { name: 'Prenume' }) as HTMLInputElement
    expect(nume.required).toBe(true)
    expect(prenume.required).toBe(true)
    expect((screen.getByRole('textbox', { name: 'Email' }) as HTMLInputElement).required).toBe(false)
  })
})
