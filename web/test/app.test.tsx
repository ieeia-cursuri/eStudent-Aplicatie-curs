import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App from '../src/App.tsx'
import { Card } from '../src/components/Card.tsx'

afterEach(cleanup)

describe('pagina de start', () => {
  it('afiseaza antetul si cele patru carduri', () => {
    render(<App />)
    expect(screen.getByText('eStudent')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Bine ați venit!' })).toBeTruthy()
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4)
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
