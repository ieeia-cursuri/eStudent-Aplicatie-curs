import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockFetch, Reply } from './fetch-mock.ts'
import { PROFESOR, renderAt } from './render.tsx'

// jsdom (browserul simulat al testelor) nu are URL.createObjectURL si nu descarca fisiere:
// le inlocuim, ca sa vedem ce fisier ar fi salvat
let saved: { href: string; download: string }[] = []
beforeEach(() => {
  saved = []
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:fisier'), revokeObjectURL: vi.fn() }))
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    saved.push({ href: this.href, download: this.download })
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('importul studentilor', () => {
  const csv = new File(['nume_student;prenume_student;nr_matricol;data_nasterii;email\nPopa;Ana;;;\n'], 'noi.csv', {
    type: 'text/csv',
  })

  it('trimite fisierul ales ca FormData, in campul "fisier"', async () => {
    const f = mockFetch({ 'POST /api/studenti/import': new Reply(201, { importati: 1 }) })
    renderAt('/studenti/import')
    const submit = screen.getByRole('button', { name: 'Importă' }) as HTMLButtonElement
    expect(submit.disabled).toBe(true) // niciun fisier ales

    fireEvent.change(screen.getByLabelText('Fișierul CSV'), { target: { files: [csv] } })
    expect(screen.getByText(/noi\.csv · 0\.1 KB/)).toBeTruthy()
    fireEvent.click(submit)

    expect((await screen.findByRole('status')).textContent).toMatch(/Au fost adăugați 1 studenți/)
    const init = f.mock.calls[0][1] ?? {}
    expect(init.body).toBeInstanceOf(FormData)
    expect((init.body as FormData).get('fisier')).toBe(csv)
    // fara content-type: il pune browserul, cu "boundary"
    expect(init.headers).not.toHaveProperty('content-type')
  })

  it('afiseaza toate mesajele serverului, cate unul pe linie', async () => {
    mockFetch({
      'POST /api/studenti/import': new Reply(400, {
        message: ['Linia 2: Numele este obligatoriu', 'Linia 5: Adresa de email nu este validă'],
      }),
    })
    renderAt('/studenti/import')
    fireEvent.change(screen.getByLabelText('Fișierul CSV'), { target: { files: [csv] } })
    fireEvent.click(screen.getByRole('button', { name: 'Importă' }))
    const items = (await screen.findByRole('alert')).querySelectorAll('li')
    expect([...items].map((li) => li.textContent)).toEqual([
      'Linia 2: Numele este obligatoriu',
      'Linia 5: Adresa de email nu este validă',
    ])
  })

  it('modelul de fisier se construieste in browser', () => {
    mockFetch({})
    renderAt('/studenti/import')
    fireEvent.click(screen.getByRole('button', { name: 'Descarcă un model' }))
    expect(saved).toEqual([{ href: 'blob:fisier', download: 'model-studenti.csv' }])
  })

  it('lista studentilor are legatura spre import doar pentru secretariat', async () => {
    mockFetch({ '/api/studenti?cautare=&pagina=1&pe_pagina=10': { elemente: [], total: 0, pagina: 1, pe_pagina: 10 } })
    renderAt('/studenti')
    expect(screen.getByRole('link', { name: 'Import CSV' })).toBeTruthy()
    cleanup()
    renderAt('/studenti', PROFESOR)
    expect(screen.queryByRole('link', { name: 'Import CSV' })).toBeNull()
  })
})

describe('exportul catalogului', () => {
  it('descarca fisierul cu numele trimis de server', async () => {
    const catalog = {
      grupa: '6403',
      disciplina: 'Sisteme',
      an_universitar: '2025-2026',
      randuri: [{ pk_student_grupa: 9, pk_student: 9, nume_student: 'Ichim', prenume_student: 'Andrei', nota: 7, data_examen: null }],
    }
    mockFetch({
      '/api/ani-universitari': [],
      '/api/grupe': [],
      '/api/discipline?grupa=5': [],
      '/api/catalog?grupa=5&disciplina=7&an=2': catalog,
      '/api/catalog/export?grupa=5&disciplina=7&an=2': new Reply(200, 'Nr.;Nume\r\n1;Ichim\r\n', {
        'content-type': 'text/csv; charset=utf-8',
        'content-disposition': 'attachment; filename="catalog-6403-SAD1-2025-2026.csv"',
      }),
    })
    renderAt('/catalog?an=2&grupa=5&disciplina=7')
    fireEvent.click(await screen.findByRole('button', { name: 'Descarcă CSV' }))
    await vi.waitFor(() => expect(saved).toEqual([{ href: 'blob:fisier', download: 'catalog-6403-SAD1-2025-2026.csv' }]))
  })
})
