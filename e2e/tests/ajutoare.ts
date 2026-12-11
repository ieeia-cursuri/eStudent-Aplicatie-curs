import { expect, type Browser, type Page } from '@playwright/test'

// Parola conturilor de laborator (sql/04_utilizatori.sql)
export const PAROLA = 'estudent2026'

export type Rol = 'secretariat' | 'profesor'

// Fisierul cu sesiunea salvata a unui rol (scris de autentificare.setup.ts, ignorat de Git)
export function fisierSesiune(rol: Rol): string {
  return `.auth/${rol}.json`
}

// Autentificarea prin formular, ca un utilizator: campurile se gasesc dupa eticheta lor
// (getByLabel), butonul dupa rolul si textul lui (getByRole). Daca formularul nu ar avea
// etichete legate de campuri, nici testul, nici un cititor de ecran nu le-ar gasi.
export async function autentificare(page: Page, utilizator: string, parola = PAROLA): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Nume de utilizator').fill(utilizator)
  await page.getByLabel('Parola').fill(parola)
  await page.getByRole('button', { name: 'Intră în aplicație' }).click()
  await expect(page.getByRole('button', { name: 'Ieșire' })).toBeVisible()
}

// O pagina noua, intr-un context de browser separat, deja autentificat cu rolul dat
// (sesiunea salvata de proiectul "setup"): ca doi utilizatori, pe doua calculatoare.
export async function paginaCa(browser: Browser, rol: Rol): Promise<Page> {
  const context = await browser.newContext({ storageState: fisierSesiune(rol) })
  return context.newPage()
}

export async function iesire(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Ieșire' }).click()
  await expect(page.getByRole('heading', { name: 'Autentificare' })).toBeVisible()
}
