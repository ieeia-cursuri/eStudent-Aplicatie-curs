import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Header } from '../src/components/Header.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
})

// Capitolul 13: variabilele de mediu Vite. Testele ruleaza in modul "test", fara .env.development;
// vi.stubEnv schimba o variabila din import.meta.env doar pentru un test.
describe('antetul', () => {
  it('arata eticheta mediului cand VITE_MEDIU are o valoare', () => {
    vi.stubEnv('VITE_MEDIU', 'dezvoltare')
    render(<Header subtitle="Gestiunea studenților și a notelor" />)
    expect(screen.getByText('dezvoltare')).toBeTruthy()
  })

  it('fara VITE_MEDIU (productie), nu are eticheta', () => {
    const { container } = render(<Header subtitle="Gestiunea studenților și a notelor" />)
    expect(container.querySelector('.mediu')).toBeNull()
    expect(import.meta.env.MODE).toBe('test') // modul in care ruleaza Vitest
  })
})
