import { cleanup, render, screen } from '@testing-library/react'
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

describe('pagina de start', () => {
  it('afiseaza antetul si cele patru carduri', () => {
    render(<App />)
    expect(screen.getByText('eStudent')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Bine ați venit!' })).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Studenți' })).toBeTruthy()
    expect(screen.getAllByText('în curând')).toHaveLength(3)
  })

  it('are legatura spre ruta /api/stare', () => {
    render(<App />)
    const link = screen.getByRole('link', { name: '/api/stare' })
    expect(link.getAttribute('href')).toBe('/api/stare')
  })
})

describe('componenta Card', () => {
  it('arata eticheta „în curând” doar pentru sectiunile indisponibile', () => {
    render(<Card title="A" description="x" />)
    render(<Card title="B" description="y" available />)
    expect(screen.getAllByText('în curând')).toHaveLength(1)
  })
})
