import { expect, test } from '@playwright/test'
import { autentificare, iesire } from './ajutoare.ts'

// Capitolul 14: autentificarea, in browser, cu toata aplicatia (nginx + NestJS + PostgreSQL).
test('o pagina protejata cere autentificarea, apoi se deschide', async ({ page }) => {
  await page.goto('/studenti')
  await expect(page).toHaveURL(/\/login$/)
  await page.getByLabel('Nume de utilizator').fill('secretariat')
  await page.getByLabel('Parola').fill('estudent2026')
  await page.getByRole('button', { name: 'Intră în aplicație' }).click()
  // dupa autentificare, pagina ceruta la inceput
  await expect(page.getByRole('heading', { name: 'Studenți' })).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(11) // antetul + 10 studenti pe pagina
  await iesire(page)
})

test('parola gresita: mesajul serverului, anuntat de role="alert"', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Nume de utilizator').fill('profesor')
  await page.getByLabel('Parola').fill('nu-este-parola')
  await page.getByRole('button', { name: 'Intră în aplicație' }).click()
  await expect(page.getByRole('alert')).toHaveText('Nume de utilizator sau parolă greșită')
})

test('dupa 5 incercari gresite, serverul refuza al saselea: 429', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Nume de utilizator').fill('atacator')
  const parola = page.getByLabel('Parola')
  const intra = page.getByRole('button', { name: 'Intră în aplicație' })
  for (let i = 1; i <= 5; i++) {
    await parola.fill(`parola-${i}`)
    await intra.click()
    await expect(page.getByRole('alert')).toHaveText('Nume de utilizator sau parolă greșită')
  }
  await parola.fill('parola-6')
  await intra.click()
  await expect(page.getByRole('alert')).toHaveText(
    'Prea multe încercări de autentificare. Încercați din nou peste un minut.',
  )
})

test('studentul vede doar situatia lui', async ({ page }) => {
  await autentificare(page, 'ioana.andries')
  await page.getByRole('link', { name: 'Situația mea' }).first().click()
  await expect(page.getByRole('heading', { name: 'Situația mea' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Studenți' })).toHaveCount(0) // meniul nu are lista
  await page.goto('/studenti')
  await expect(page.getByText('Acces interzis')).toBeVisible()
})
