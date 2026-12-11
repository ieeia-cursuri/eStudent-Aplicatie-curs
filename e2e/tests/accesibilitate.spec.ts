import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { fisierSesiune } from './ajutoare.ts'

// Capitolul 14: verificarea automata a accesibilitatii cu axe-core: etichetele campurilor,
// contrastul culorilor, rolurile si numele elementelor, limba paginii (regulile WCAG 2.1, nivelul AA).
// Un program nu gaseste toate problemele, dar le gaseste pe cele mai frecvente, la fiecare rulare.
const PAGINI = [
  '/studenti',
  '/studenti/nou',
  '/studenti/import',
  '/inscrieri?an=3&grupa=5',
  '/catalog?an=2&grupa=5&disciplina=7',
  '/rapoarte?an=2',
]

test('pagina de autentificare nu are probleme de accesibilitate', async ({ page }) => {
  await page.goto('/login')
  const rezultat = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(rezultat.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
})

test.describe('paginile secretariatului', () => {
  // sesiunea salvata de proiectul "setup": fara autentificare in fiecare test
  test.use({ storageState: fisierSesiune('secretariat') })

  for (const adresa of PAGINI) {
    test(`${adresa} nu are probleme de accesibilitate`, async ({ page }) => {
      await page.goto(adresa)
      await page.waitForLoadState('networkidle')
      const rezultat = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      expect(rezultat.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([])
    })
  }
})
