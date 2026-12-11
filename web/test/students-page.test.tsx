import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.tsx'
import { mockFetch } from './fetch-mock.ts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// o pagina de raspuns, cu forma raspunsului real al serverului
function page(names: string[], total: number, pagina = 1) {
  return {
    elemente: names.map((n, i) => ({
      pk_student: pagina * 100 + i,
      nume_student: n,
      prenume_student: 'Ion',
      nr_matricol: 1000 + i,
      email: null,
    })),
    total,
    pagina,
    pe_pagina: 10,
  }
}
const first10 = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10']

function renderAt(address: string) {
  return render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}

describe('lista studentilor', () => {
  it('arata prima pagina si informatiile de paginare', async () => {
    mockFetch({ '/api/studenti?cautare=&pagina=1&pe_pagina=10': page(first10, 12) })
    renderAt('/studenti')
    expect(await screen.findByText('A1')).toBeTruthy()
    // 10 linii de date + linia cu titlurile coloanelor
    expect(screen.getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Pagina 1 din 2 · 12 studenți')).toBeTruthy()
    expect((screen.getByRole('button', { name: '‹ Înapoi' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('butonul „Înainte” cere pagina a doua', async () => {
    const f = mockFetch({
      '/api/studenti?cautare=&pagina=1&pe_pagina=10': page(first10, 12),
      '/api/studenti?cautare=&pagina=2&pe_pagina=10': page(['B1', 'B2'], 12, 2),
    })
    renderAt('/studenti')
    fireEvent.click(await screen.findByRole('button', { name: 'Înainte ›' }))
    expect(await screen.findByText('B2')).toBeTruthy()
    expect(screen.getByText('Pagina 2 din 2 · 12 studenți')).toBeTruthy()
    expect(f).toHaveBeenLastCalledWith('/api/studenti?cautare=&pagina=2&pe_pagina=10')
  })

  it('cautarea trimite textul la server si revine la pagina 1', async () => {
    const f = mockFetch({
      '/api/studenti?cautare=&pagina=1&pe_pagina=10': page(first10, 12),
      '/api/studenti?cautare=pop&pagina=1&pe_pagina=10': page(['Popescu'], 1),
    })
    renderAt('/studenti')
    await screen.findByText('A1')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '  pop ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Caută' }))
    expect(await screen.findByText('Popescu')).toBeTruthy()
    expect(f).toHaveBeenLastCalledWith('/api/studenti?cautare=pop&pagina=1&pe_pagina=10')
    expect(screen.getByText('Pagina 1 din 1 · 1 studenți')).toBeTruthy()
  })

  it('cautarea din adresa, fara rezultate, afiseaza un mesaj', async () => {
    mockFetch({ '/api/studenti?cautare=xyz&pagina=1&pe_pagina=10': page([], 0) })
    renderAt('/studenti?cautare=xyz')
    expect(await screen.findByText('Niciun student nu corespunde căutării „xyz”.')).toBeTruthy()
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('xyz')
  })

  it('numele studentului duce la fisa lui', async () => {
    mockFetch({ '/api/studenti?cautare=&pagina=1&pe_pagina=10': page(first10, 12) })
    renderAt('/studenti')
    expect((await screen.findByRole('link', { name: 'A1' })).getAttribute('href')).toBe('/studenti/100')
  })

  it('are butonul „+ Student nou”', async () => {
    mockFetch({ '/api/studenti?cautare=&pagina=1&pe_pagina=10': page(first10, 12) })
    renderAt('/studenti')
    expect(screen.getByRole('link', { name: '+ Student nou' }).getAttribute('href')).toBe('/studenti/nou')
  })

  it('arata un mesaj de eroare cand serverul raspunde cu eroare', async () => {
    mockFetch({})
    renderAt('/studenti')
    expect(await screen.findByText(/Nu pot încărca lista/)).toBeTruthy()
  })
})
