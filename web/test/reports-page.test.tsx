import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatPercent, summarize } from '../src/report-summary.ts'
import { mockFetch } from './fetch-mock.ts'
import { PROFESOR, renderAt } from './render.tsx'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const distribution = [4, 5, 6, 7, 8, 9, 10]
  .map((nota, i) => ({ nota, numar: [2, 3, 5, 5, 6, 6, 5][i] }))
  .concat([1, 2, 3].map((nota) => ({ nota, numar: 0 })))
  .sort((a, b) => a.nota - b.nota)
const groups = [
  { pk_grupa: 4, cod_grupa: '6402', studenti: 3, promovati: 2, media: 6.2 },
  { pk_grupa: 5, cod_grupa: '6403', studenti: 6, promovati: 6, media: 7.88 },
]

describe('rezumatul distributiei (functie pura)', () => {
  it('totalul, media si partea notelor de trecere', () => {
    const s = summarize(distribution)
    expect(s.total).toBe(32)
    expect(s.average).toBe(7.5) // 240 / 32
    expect(formatPercent(s.passRate)).toBe('94 %') // 30 din 32
  })

  it('fara note: media si procentul lipsesc', () => {
    expect(summarize([{ nota: 5, numar: 0 }])).toEqual({ total: 0, average: null, passRate: null })
    expect(formatPercent(null)).toBe('–')
  })
})

describe('pagina Rapoarte', () => {
  it('anul din adresa: rezumatul, graficul si tabelul grupelor', async () => {
    mockFetch({
      '/api/ani-universitari': [{ pk_an_universitar: 2, cod_an_universitar: '2025-2026' }],
      '/api/rapoarte/distributia-notelor?an=2': distribution,
      '/api/rapoarte/grupe?an=2': groups,
    })
    const { container } = renderAt('/rapoarte?an=2', PROFESOR)
    expect(await screen.findByText('94 %')).toBeTruthy()
    expect(screen.getByText('7,50')).toBeTruthy() // media, cu virgula
    const table = await screen.findByRole('table')
    const rows = within(table).getAllByRole('row')
    expect(rows[1].textContent).toBe('640232' + '67 %' + '6,20')
    expect(container.querySelectorAll('svg.recharts-surface').length).toBeGreaterThanOrEqual(2) // cele doua grafice
  })

  it('fara an ales nu se cere niciun raport', () => {
    const f = mockFetch({ '/api/ani-universitari': [] })
    renderAt('/rapoarte', PROFESOR)
    expect(f.mock.calls.some(([url]) => String(url).startsWith('/api/rapoarte'))).toBe(false)
  })
})
