import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, Reply, sentBody } from './fetch-mock.ts'
import { PROFESOR, renderAt } from './render.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const years = [
  { pk_an_universitar: 2, cod_an_universitar: '2025-2026' },
  { pk_an_universitar: 3, cod_an_universitar: '2026-2027' },
]
const groups = [
  { pk_grupa: 1, cod_grupa: '6301', descriere_grupa: null, pk_specializare: 2, pk_an_studiu: 3 },
  { pk_grupa: 5, cod_grupa: '6403', descriere_grupa: null, pk_specializare: 1, pk_an_studiu: 4 },
]
const disciplines = [
  { pk_disciplina: 7, cod_disciplina: 'SAD1', denumire_disciplina: 'Sisteme', semestru: 1, credite: 5, tip_disciplina: 'OB' },
]
const catalog = {
  grupa: '6403',
  disciplina: 'Sisteme',
  an_universitar: '2026-2027',
  randuri: [
    { pk_student_grupa: 30, pk_student: 7, nume_student: 'Hogaș', prenume_student: 'Ionel', nota: null, data_examen: null },
    { pk_student_grupa: 31, pk_student: 9, nume_student: 'Ichim', prenume_student: 'Andrei', nota: 8, data_examen: null },
  ],
}
const common = { '/api/ani-universitari': years, '/api/grupe': groups, '/api/discipline?grupa=5': disciplines }

describe('pagina Catalog', () => {
  it('disciplina se poate alege doar dupa grupa (liste dependente)', async () => {
    mockFetch(common)
    renderAt('/catalog')
    const disciplina = screen.getByLabelText('Disciplina') as HTMLSelectElement
    expect(disciplina.disabled).toBe(true)
    // optiunile grupelor sosesc de la server
    await screen.findByRole('option', { name: '6403' })
    fireEvent.change(screen.getByLabelText('Grupa'), { target: { value: '5' } })
    expect(await screen.findByRole('option', { name: 'SAD1 – Sisteme (sem. 1)' })).toBeTruthy()
    expect(disciplina.disabled).toBe(false)
  })

  it('cu toate alegerile in adresa, afiseaza catalogul; salveaza doar notele schimbate', async () => {
    const f = mockFetch({
      ...common,
      '/api/catalog?grupa=5&disciplina=7&an=3': catalog,
      'PUT /api/catalog': { adaugate: 1, modificate: 1, sterse: 0 },
    })
    renderAt('/catalog?an=3&grupa=5&disciplina=7', PROFESOR) // doar profesorii dau note
    expect(await screen.findByRole('heading', { name: 'Sisteme · grupa 6403 · 2026-2027' })).toBeTruthy()
    const save = screen.getByRole('button', { name: /Salvează notele/ }) as HTMLButtonElement
    expect(save.disabled).toBe(true) // nimic schimbat inca

    fireEvent.change(screen.getByLabelText('Nota Hogaș Ionel'), { target: { value: '10' } })
    fireEvent.change(screen.getByLabelText('Nota Ichim Andrei'), { target: { value: '9' } })
    fireEvent.change(screen.getByLabelText('Data examenului'), { target: { value: '2027-01-25' } })
    expect(save.textContent).toBe('Salvează notele (2)')
    fireEvent.click(save)

    expect((await screen.findByRole('status')).textContent).toBe('Salvat: 1 note adăugate, 1 modificate, 0 șterse.')
    const put = f.mock.calls.findIndex(([, init]) => init?.method === 'PUT')
    expect(sentBody(f, put)).toEqual({
      grupa: 5,
      disciplina: 7,
      an: 3,
      data_examen: '2027-01-25',
      note: [
        { pk_student_grupa: 30, nota: 10 },
        { pk_student_grupa: 31, nota: 9 },
      ],
    })
  })

  it('o nota gresita blocheaza salvarea', async () => {
    mockFetch({ ...common, '/api/catalog?grupa=5&disciplina=7&an=3': catalog })
    renderAt('/catalog?an=3&grupa=5&disciplina=7', PROFESOR) // doar profesorii dau note
    fireEvent.change(await screen.findByLabelText('Nota Hogaș Ionel'), { target: { value: '11' } })
    expect(screen.getByText(/Notele sunt numere întregi între 1 și 10/)).toBeTruthy()
    expect((screen.getByRole('button', { name: /Salvează notele/ }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('refuzul serverului este afisat', async () => {
    mockFetch({
      ...common,
      '/api/catalog?grupa=5&disciplina=7&an=3': catalog,
      'PUT /api/catalog': new Reply(400, { message: 'Unii studenți nu sunt înscriși', statusCode: 400 }),
    })
    renderAt('/catalog?an=3&grupa=5&disciplina=7', PROFESOR) // doar profesorii dau note
    fireEvent.change(await screen.findByLabelText('Nota Hogaș Ionel'), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('button', { name: /Salvează notele/ }))
    expect((await screen.findByRole('alert')).textContent).toBe('Unii studenți nu sunt înscriși')
  })

  it('meniul are legatura Catalog', () => {
    mockFetch(common)
    renderAt('/catalog')
    const nav = screen.getByRole('navigation')
    expect(within(nav).getByRole('link', { name: 'Catalog' }).className).toContain('active')
  })
})
