import { expect, test, type Page } from '@playwright/test'

// Capitolul 14: teste end-to-end, ca un utilizator in fata browserului.
// Aplicatia ruleaza din Docker (global-setup.ts), cu o baza de date noua, creata din baza-si-teste/sql/.

// Autentificarea prin formular: campurile se gasesc dupa eticheta lor (getByLabel),
// butonul dupa rolul si textul lui (getByRole), exact cum le vede un utilizator.
async function autentificare(page: Page, utilizator: string): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Nume de utilizator').fill(utilizator)
  await page.getByLabel('Parola').fill('estudent2026') // parola conturilor de laborator
  await page.getByRole('button', { name: 'Intră în aplicație' }).click()
  await expect(page.getByRole('button', { name: 'Ieșire' })).toBeVisible()
}

test('secretariatul se autentifica si cauta un student in lista', async ({ page }) => {
  await autentificare(page, 'secretariat')
  // getByRole('navigation'): legatura din meniu (pe pagina de start mai este una, pe card)
  await page.getByRole('navigation').getByRole('link', { name: 'Studenți' }).click()
  await expect(page).toHaveURL('/studenti')
  await page.getByLabel('Caută după nume sau prenume').fill('andrie')
  await page.getByRole('button', { name: 'Caută', exact: true }).click()
  await expect(page.getByRole('link', { name: /Andrieș/ })).toBeVisible()
})

test('profesorul da o nota in catalog', async ({ page }) => {
  await autentificare(page, 'profesor')
  await page.goto('/catalog')
  // /^Grupa/: eticheta unei liste de selectie contine si optiunea aleasa ("Grupa Alegeți grupa")
  await page.getByLabel(/^Anul universitar/).selectOption({ label: '2026-2027' })
  await page.getByLabel(/^Grupa/).selectOption({ label: '6403' })
  await page.getByLabel(/^Disciplina/).selectOption({ label: 'SAD1 – Sisteme de achiziție a datelor I (sem. 1)' })
  await page.getByLabel('Nota Moisă Cristina').fill('9')
  await page.getByLabel('Data examenului').fill('2027-01-25')
  await page.getByRole('button', { name: 'Salvează notele (1)' }).click()
  await expect(page.getByRole('status')).toHaveText('Salvat: 1 note adăugate, 0 modificate, 0 șterse.')
})
