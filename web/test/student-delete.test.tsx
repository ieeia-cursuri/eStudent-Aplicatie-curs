import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, Reply } from './fetch-mock.ts'
import { renderAt } from './render.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const student = {
  pk_student: 21,
  nume_student: 'Popa',
  prenume_student: 'Irina',
  nr_matricol: null,
  data_nasterii: null,
  email: null,
  studenti_grupe: [],
}
const emptyList = { elemente: [], total: 0, pagina: 1, pe_pagina: 10 }

describe('stergerea studentului', () => {
  it('dupa confirmare trimite DELETE si revine la lista', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const f = mockFetch({
      '/api/studenti/21': student,
      'DELETE /api/studenti/21': new Reply(204, null),
      '/api/studenti?cautare=&pagina=1&pe_pagina=10': emptyList,
    })
    renderAt('/studenti/21')
    fireEvent.click(await screen.findByRole('button', { name: 'Șterge studentul' }))
    expect(confirm).toHaveBeenCalledWith('Ștergeți studentul Popa Irina?')
    // dupa stergere: pagina listei
    expect(await screen.findByRole('heading', { level: 1, name: 'Studenți' })).toBeTruthy()
    expect(f.mock.calls.some(([url, init]) => url === '/api/studenti/21' && init?.method === 'DELETE')).toBe(true)
  })

  it('fara confirmare nu se trimite nimic', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const f = mockFetch({ '/api/studenti/21': student })
    renderAt('/studenti/21')
    fireEvent.click(await screen.findByRole('button', { name: 'Șterge studentul' }))
    expect(f).toHaveBeenCalledTimes(1) // doar citirea fisei
  })

  it('refuzul serverului (409) apare pe fisa', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    mockFetch({
      '/api/studenti/21': student,
      'DELETE /api/studenti/21': new Reply(409, {
        message: 'Studentul este înscris într-o grupă și nu poate fi șters',
        error: 'Conflict',
        statusCode: 409,
      }),
    })
    renderAt('/studenti/21')
    fireEvent.click(await screen.findByRole('button', { name: 'Șterge studentul' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Studentul este înscris într-o grupă și nu poate fi șters')
    expect(screen.getByRole('heading', { level: 1, name: 'Popa Irina' })).toBeTruthy()
  })
})
