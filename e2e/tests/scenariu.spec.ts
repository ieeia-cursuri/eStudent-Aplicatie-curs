import { expect, test } from '@playwright/test'
import { paginaCa } from './ajutoare.ts'

// Capitolul 14: scenariul complet al aplicatiei, ca o zi de lucru, prin trei roluri:
// secretariatul adauga un student si il inscrie, profesorul ii da o nota, secretariatul
// vede nota si media in fisa studentului. Pasii depind unul de altul: test.describe.serial.
// Fiecare rol lucreaza in contextul lui de browser (paginaCa), cu sesiunea salvata de setup.
test.describe.serial('de la studentul nou la nota din fisa', () => {
  const NUME = 'Testescu'
  const PRENUME = 'Elena'
  let fisa = '' // adresa fisei studentului adaugat

  test('secretariatul adauga studentul', async ({ browser }) => {
    const page = await paginaCa(browser, 'secretariat')
    await page.goto('/studenti/nou')
    // exact: altfel 'Nume' s-ar potrivi si cu 'Prenume'
    await page.getByRole('textbox', { name: 'Nume', exact: true }).fill(NUME)
    await page.getByRole('textbox', { name: 'Prenume', exact: true }).fill(PRENUME)
    await page.getByLabel('Număr matricol').fill('1201')
    await page.getByLabel('Data nașterii').fill('2006-05-14')
    await page.getByLabel('Email').fill('elena.testescu@student.exemplu.ro')
    await page.getByRole('button', { name: 'Salvează' }).click()
    await expect(page.getByRole('heading', { name: `${NUME} ${PRENUME}` })).toBeVisible()
    fisa = new URL(page.url()).pathname
    expect(fisa).toMatch(/^\/studenti\/\d+$/)
    await expect(page.getByText('Studentul nu a fost înscris în niciun an universitar.')).toBeVisible()
  })

  test('secretariatul il inscrie in grupa 6403, in 2026-2027', async ({ browser }) => {
    const page = await paginaCa(browser, 'secretariat')
    await page.goto('/inscrieri')
    await page.getByLabel(/^Anul universitar/).selectOption({ label: '2026-2027' })
    await page.getByLabel(/^Grupa/).selectOption({ label: '6403' })
    await page.getByRole('button', { name: 'Înscrie studenți...' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel(new RegExp(`${NUME} ${PRENUME}`)).check()
    await dialog.getByRole('button', { name: 'Înscrie (1)' }).click()
    await expect(page.getByRole('status')).toContainText('1')
    await expect(page.getByRole('cell', { name: new RegExp(NUME) })).toBeVisible()
  })

  test('profesorul ii da nota 9 la SAD1', async ({ browser }) => {
    const page = await paginaCa(browser, 'profesor')
    await page.goto('/catalog')
    // /^Grupa/: numele accesibil al unui <select> din <label> contine si optiunea aleasa
    // ('Grupa Alegeți grupa'), iar 'Disciplina ... Alegeți întâi grupa' contine si el cuvantul grupa
    await page.getByLabel(/^Anul universitar/).selectOption({ label: '2026-2027' })
    await page.getByLabel(/^Grupa/).selectOption({ label: '6403' })
    await page.getByLabel(/^Disciplina/).selectOption({ label: 'SAD1 – Sisteme de achiziție a datelor I (sem. 1)' })
    await page.getByLabel(`Nota ${NUME} ${PRENUME}`).fill('9')
    await page.getByLabel('Data examenului').fill('2027-01-25')
    await page.getByRole('button', { name: 'Salvează notele (1)' }).click()
    await expect(page.getByRole('status')).toHaveText('Salvat: 1 note adăugate, 0 modificate, 0 șterse.')
  })

  test('secretariatul vede nota si media in fisa', async ({ browser }) => {
    const page = await paginaCa(browser, 'secretariat')
    await page.goto(fisa)
    const rand = page.getByRole('row', { name: /Sisteme de achiziție a datelor I/ })
    await expect(rand).toContainText('9')
    await expect(rand).toContainText('25.01.2027')
    await expect(page.getByText('Media ponderată: 9,00')).toBeVisible()
  })
})
