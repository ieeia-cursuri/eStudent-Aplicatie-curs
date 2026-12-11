import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.tsx'
import { Card } from '../src/components/Card.tsx'
import { mockFetch } from './fetch-mock.ts'

beforeEach(() => {
  mockFetch({ '/api/domenii': [], '/api/specializari': [], '/api/grupe': [] })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

// MemoryRouter: un router care tine adresa in memorie, potrivit pentru teste
function renderAt(address: string) {
  return render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}

describe('pagina de start', () => {
  it('afiseaza antetul si cele patru carduri', () => {
    renderAt('/')
    expect(screen.getByText('eStudent')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Bine ați venit!' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Studenți' })).toBeTruthy()
    expect(screen.getAllByText('în curând')).toHaveLength(2)
  })

  it('are legatura spre ruta /api/stare', () => {
    renderAt('/')
    const link = screen.getByRole('link', { name: '/api/stare' })
    expect(link.getAttribute('href')).toBe('/api/stare')
  })
})

describe('rutele aplicatiei', () => {
  it('meniul marcheaza pagina curenta', () => {
    renderAt('/')
    const nav = screen.getByRole('navigation')
    expect(nav.querySelector('a.active')?.textContent).toBe('Acasă')
  })

  it('cardul Studenti duce la /studenti', () => {
    renderAt('/')
    // doua legaturi „Studenți”: in meniu si in titlul cardului; ambele duc la /studenti
    const links = screen.getAllByRole('link', { name: 'Studenți' })
    expect(links).toHaveLength(2)
    for (const link of links) expect(link.getAttribute('href')).toBe('/studenti')
  })

  it('o adresa necunoscuta afiseaza pagina „Pagina nu există”', () => {
    renderAt('/nu-exista')
    expect(screen.getByRole('heading', { level: 1, name: 'Pagina nu există' })).toBeTruthy()
  })
})

describe('componenta Card', () => {
  it('arata eticheta „în curând” doar pentru sectiunile indisponibile', () => {
    render(<Card title="A" description="x" />)
    render(<Card title="B" description="y" available />)
    expect(screen.getAllByText('în curând')).toHaveLength(1)
  })
})
