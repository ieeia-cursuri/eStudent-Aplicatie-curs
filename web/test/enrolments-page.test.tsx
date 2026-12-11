import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, Reply } from './fetch-mock.ts'
import { renderAt } from './render.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const years = [{ pk_an_universitar: 3, cod_an_universitar: '2026-2027' }]
const groups = [{ pk_grupa: 3, cod_grupa: '6401', descriere_grupa: null, pk_specializare: 2, pk_an_studiu: 4 }]
const candidates = [
  { pk_student: 1, nume_student: 'Andrieș', prenume_student: 'Ioana', ultima_grupa: '6401 (2025-2026)' },
  { pk_student: 2, nume_student: 'Bălan', prenume_student: 'Mihai', ultima_grupa: '6401 (2025-2026)' },
  { pk_student: 6, nume_student: 'Condurache', prenume_student: 'George', ultima_grupa: null },
]
const common = {
  '/api/ani-universitari': years,
  '/api/grupe': groups,
  '/api/inscrieri/candidati?an=3': candidates,
  '/api/inscrieri?grupa=3&an=3': [],
}

// trimiterea POST, printre toate cererile facute de pagina
function postBody(f: ReturnType<typeof mockFetch>): unknown {
  const call = f.mock.calls.find((c) => c[1]?.method === 'POST')
  return JSON.parse(String(call?.[1]?.body))
}

describe('pagina Înscrieri', () => {
  it('fereastra de dialog: bifele, numarul lor si inscrierea', async () => {
    const f = mockFetch({ ...common, 'POST /api/inscrieri': new Reply(201, { inscrisi: 2 }) })
    renderAt('/inscrieri?an=3&grupa=3')
    expect(await screen.findByText('Niciun student înscris.')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Înscrie studenți...' }))
    const dialog = screen.getByRole('dialog', { name: 'Înscriere în grupa 6401, anul universitar 2026-2027' })
    await within(dialog).findByText('fără înscrieri')
    const submit = within(dialog).getByRole('button', { name: 'Înscrie (0)' }) as HTMLButtonElement
    expect(submit.disabled).toBe(true)

    // starea ridicata: bifa din lista schimba si textul butonului din fereastra
    fireEvent.click(within(dialog).getByLabelText(/Andrieș Ioana/))
    fireEvent.click(within(dialog).getByLabelText(/Condurache George/))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Înscrie (2)' }))

    expect(await screen.findByText('S-au înscris 2 studenți în grupa 6401.')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(postBody(f)).toEqual({ pk_grupa: 3, pk_an_universitar: 3, studenti: [1, 6] })
  })

  it('„Toți” bifeaza toti studentii; Escape inchide fereastra', async () => {
    mockFetch(common)
    renderAt('/inscrieri?an=3&grupa=3')
    fireEvent.click(await screen.findByRole('button', { name: 'Înscrie studenți...' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(await within(dialog).findByRole('button', { name: 'Toți' }))
    expect(within(dialog).getByRole('button', { name: 'Înscrie (3)' })).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('eroarea serverului (409) apare in fereastra, care ramane deschisa', async () => {
    const message = 'Unul dintre studenți este deja înscris în acest an universitar; nu s-a înscris niciunul'
    mockFetch({ ...common, 'POST /api/inscrieri': new Reply(409, { message, statusCode: 409 }) })
    renderAt('/inscrieri?an=3&grupa=3')
    fireEvent.click(await screen.findByRole('button', { name: 'Înscrie studenți...' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(await within(dialog).findByLabelText(/Bălan Mihai/))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Înscrie (1)' }))
    expect(await within(dialog).findByText(message)).toBeTruthy()
  })
})
