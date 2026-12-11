import { test as setup } from '@playwright/test'
import { autentificare, fisierSesiune, type Rol } from './ajutoare.ts'

// Capitolul 14: proiectul "setup" ruleaza inaintea testelor si se autentifica O SINGURA DATA
// pentru fiecare rol. storageState salveaza starea browserului (cookie-uri si localStorage, unde
// interfata tine tokenul, capitolul 9) intr-un fisier, pe care testele il refolosesc.
// Altfel, fiecare test s-ar autentifica din nou: mai lent si, de la capitolul 14, oprit de limita
// de 5 autentificari pe minut pentru acelasi cont.
for (const rol of ['secretariat', 'profesor'] satisfies Rol[]) {
  setup(`autentificare: ${rol}`, async ({ page }) => {
    await autentificare(page, rol)
    await page.context().storageState({ path: fisierSesiune(rol) })
  })
}
