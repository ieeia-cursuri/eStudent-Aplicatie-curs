// Capturile de ecran din lectii: deschide interfata (Vite, http://localhost:5173)
// in Chrome si salveaza imaginile in docs/img/. Serverul (api) si interfata (web)
// trebuie sa fie pornite, pe baza de lucru.
// Utilizare: node scripts/capturi/capturi.mjs <etapa> [fisier]     (ex. 1)
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { porneste } from './browser.mjs';

const WEB = process.env.WEB_URL ?? 'http://localhost:5173';
const IMG = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'img');
mkdirSync(IMG, { recursive: true });

// Din capitolul 9, paginile cer autentificare: completeaza formularul de login
// (cont de laborator, sql/04_utilizatori.sql) si asteapta pagina de start.
async function autentificare(p, web, utilizator = 'secretariat') {
  await p.goto(web + '/login');
  await p.getByLabel('Nume de utilizator').fill(utilizator);
  await p.getByLabel('Parola').fill('estudent2026');
  await p.getByRole('button', { name: 'Intră în aplicație' }).click();
  await p.getByRole('button', { name: 'Ieșire' }).waitFor();
}

// pentru fiecare etapa: lista capturilor { fisier, pagina, inainte?, latime?, inaltime?, element? }
const CAPTURI = {
  1: [
    { fisier: '01-pagina-start.png', pagina: '/', inaltime: 420 },
    { fisier: '01-api-stare.png', pagina: '/api/stare', latime: 640, inaltime: 120 },
  ],
  2: [
    { fisier: '02-structura-facultatii.png', pagina: '/', intreaga: true },
    { fisier: '02-api-domenii.png', pagina: '/api/domenii', latime: 900, inaltime: 120 },
  ],
  3: [
    { fisier: '03-lista-studentilor.png', pagina: '/studenti', intreaga: true },
    { fisier: '03-cautare.png', pagina: '/studenti?cautare=ion', inaltime: 400, intreaga: true },
    { fisier: '03-pagina-2.png', pagina: '/studenti?pagina=2', intreaga: true },
  ],
  4: [
    { fisier: '04-fisa-studentului.png', pagina: '/studenti/8', intreaga: true },
    { fisier: '04-fara-inscrieri.png', pagina: '/studenti/6', inaltime: 460 },
    { fisier: '04-inexistent.png', pagina: '/studenti/999', inaltime: 260 },
  ],
  5: [
    { fisier: '05-lista-buton.png', pagina: '/studenti', inaltime: 300 },
    { fisier: '05-modifica.png', pagina: '/studenti/1/modifica', inaltime: 620 },
    {
      // formular trimis cu date gresite: serverul raspunde 400, nu se salveaza nimic
      fisier: '05-student-nou-erori.png',
      pagina: '/studenti/nou',
      inaltime: 760,
      inainte: async (p) => {
        await p.getByLabel('Număr matricol').fill('-5');
        await p.getByLabel('Email').fill('ioana@');
        await p.getByRole('button', { name: 'Salvează' }).click();
        await p.getByRole('alert').waitFor();
      },
    },
  ],
  6: [
    { fisier: '06-fisa-butoane.png', pagina: '/studenti/1', inaltime: 380 },
    {
      // studentul 1 este inscris intr-o grupa: serverul refuza stergerea (409), nu se sterge nimic
      fisier: '06-stergere-refuzata.png',
      pagina: '/studenti/1',
      inaltime: 420,
      inainte: async (p) => {
        p.once('dialog', (d) => d.accept()); // apasa OK in fereastra de confirmare
        await p.getByRole('button', { name: 'Șterge studentul' }).click();
        await p.getByRole('alert').waitFor();
      },
    },
    {
      fisier: '06-swagger.png',
      pagina: '/api/docs',
      inaltime: 900,
      inainte: async (p) => {
        await p.getByText('eStudent API').first().waitFor();
      },
    },
  ],
  7: [
    { fisier: '07-catalog.png', pagina: '/catalog?an=2&grupa=5&disciplina=7', intreaga: true },
    {
      // note scrise, inca nesalvate; 11 este marcata ca gresita
      fisier: '07-catalog-editare.png',
      pagina: '/catalog?an=3&grupa=5&disciplina=7',
      inaltime: 560,
      intreaga: true,
      inainte: async (p) => {
        const campuri = p.getByRole('spinbutton');
        await campuri.nth(0).fill('9');
        await campuri.nth(1).fill('11');
      },
    },
    {
      // salvarea scrie in baza de lucru; autorul sterge apoi notele (vezi lectia 7)
      fisier: '07-catalog-salvat.png',
      pagina: '/catalog?an=3&grupa=5&disciplina=7',
      inaltime: 560,
      intreaga: true,
      inainte: async (p) => {
        const campuri = p.getByRole('spinbutton');
        await campuri.nth(0).fill('9');
        await campuri.nth(1).fill('7');
        await p.getByRole('button', { name: /Salvează notele/ }).click();
        await p.getByRole('status').waitFor();
      },
    },
  ],
  8: [
    { fisier: '08-inscrieri.png', pagina: '/inscrieri?an=2&grupa=5', intreaga: true },
    {
      // fereastra de dialog, cu trei studenti bifati
      fisier: '08-dialog.png',
      pagina: '/inscrieri?an=3&grupa=3',
      inaltime: 760,
      inainte: async (p) => {
        await p.getByRole('button', { name: 'Înscrie studenți...' }).click();
        const d = p.getByRole('dialog');
        for (const nume of [/Andrieș Ioana/, /Bălan Mihai/, /Burlacu Cosmin/]) await d.getByLabel(nume).check();
      },
    },
    {
      // inscrierea scrie in baza de lucru; autorul sterge apoi inscrierile (vezi lectia 8)
      fisier: '08-inscriere-reusita.png',
      pagina: '/inscrieri?an=3&grupa=3',
      intreaga: true,
      inainte: async (p) => {
        await p.getByRole('button', { name: 'Înscrie studenți...' }).click();
        const d = p.getByRole('dialog');
        for (const nume of [/Andrieș Ioana/, /Bălan Mihai/, /Burlacu Cosmin/]) await d.getByLabel(nume).check();
        await d.getByRole('button', { name: 'Înscrie (3)' }).click();
        await p.getByRole('status').waitFor();
      },
    },
    {
      // intre deschiderea ferestrei si trimitere, studentul a fost inscris in alta grupa
      // (simulam a doua secretara cu o cerere fetch); serverul refuza (409)
      fisier: '08-inscriere-refuzata.png',
      pagina: '/inscrieri?an=3&grupa=4',
      inaltime: 760,
      inainte: async (p) => {
        await p.getByRole('button', { name: 'Înscrie studenți...' }).click();
        const d = p.getByRole('dialog');
        await d.getByLabel(/Burlacu Lucian/).check();
        await d.getByLabel(/Chiriac Ionuț/).check();
        await p.evaluate(() =>
          fetch('/api/inscrieri', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ pk_grupa: 3, pk_an_universitar: 3, studenti: [5] }),
          }),
        );
        await d.getByRole('button', { name: 'Înscrie (2)' }).click();
        await d.locator('.eroare').waitFor();
      },
    },
  ],
  9: [
    // fara sesiune, adresa /studenti duce la pagina de autentificare
    { fisier: '09-login.png', pagina: '/studenti', inaltime: 460 },
    {
      fisier: '09-login-gresit.png',
      pagina: '/login',
      inaltime: 520,
      inainte: async (p) => {
        await p.getByLabel('Nume de utilizator').fill('secretariat');
        await p.getByLabel('Parola').fill('parola-gresita');
        await p.getByRole('button', { name: 'Intră în aplicație' }).click();
        await p.getByRole('alert').waitFor();
      },
    },
    { fisier: '09-autentificat.png', pagina: '/', inaltime: 420, autentificare },
  ],
  10: [
    {
      fisier: '10-situatia-mea.png',
      pagina: '/situatia-mea',
      intreaga: true,
      autentificare: (p, web) => autentificare(p, web, 'ioana.andries'),
    },
    {
      fisier: '10-acces-interzis.png',
      pagina: '/studenti',
      inaltime: 300,
      autentificare: (p, web) => autentificare(p, web, 'ioana.andries'),
    },
    {
      fisier: '10-fisa-profesor.png',
      pagina: '/studenti/8',
      inaltime: 420,
      autentificare: (p, web) => autentificare(p, web, 'profesor'),
    },
    {
      fisier: '10-catalog-secretariat.png',
      pagina: '/catalog?an=2&grupa=5&disciplina=7',
      intreaga: true,
      autentificare,
    },
  ],
  11: [
    {
      fisier: '11-rapoarte.png',
      pagina: '/rapoarte?an=2',
      intreaga: true,
      autentificare: (p, web) => autentificare(p, web, 'profesor'),
      inainte: async (p) => {
        await p.locator('svg.recharts-surface').nth(1).waitFor();
      },
    },
    {
      // eticheta (Tooltip) aparuta deasupra barei notei 8
      fisier: '11-tooltip.png',
      pagina: '/rapoarte?an=2',
      element: '.raport >> nth=0',
      autentificare: (p, web) => autentificare(p, web, 'profesor'),
      inainte: async (p) => {
        const bar = p.locator('.recharts-bar-rectangle').nth(4);
        await bar.hover();
        await p.locator('.recharts-tooltip-wrapper').first().waitFor();
      },
    },
  ],
  12: [
    { fisier: '12-lista-import.png', pagina: '/studenti', inaltime: 300, autentificare },
    {
      // un fisier cu greseli: serverul raspunde 400 cu cate un mesaj pe linie
      fisier: '12-import-erori.png',
      pagina: '/studenti/import',
      inaltime: 600,
      autentificare,
      inainte: async (p) => {
        const csv = 'nume_student;prenume_student;nr_matricol;data_nasterii;email\r\n' +
          'Popa;Ana;1101;2006-04-12;ana.popa@student.exemplu.ro\r\n;Dan;1102;;\r\nRusu;Ion;11o3;2006-02-30;ion.rusu\r\n';
        await p.getByLabel('Fișierul CSV').setInputFiles({ name: 'studenti-gresit.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
        await p.getByRole('button', { name: 'Importă' }).click();
        await p.getByRole('alert').waitFor();
      },
    },
    {
      // fisierul exemplu din docs/exemple (studentii adaugati se sterg dupa captura)
      fisier: '12-import-reusit.png',
      pagina: '/studenti/import',
      inaltime: 560,
      autentificare,
      inainte: async (p) => {
        await p.getByLabel('Fișierul CSV').setInputFiles('docs/exemple/studenti-noi.csv');
        await p.getByRole('button', { name: 'Importă' }).click();
        await p.getByRole('status').waitFor();
      },
    },
    {
      // butonul Descarca CSV; fisierul descarcat se pastreaza in .lucru/ pentru lectie
      fisier: '12-catalog-csv.png',
      pagina: '/catalog?an=2&grupa=5&disciplina=7',
      inaltime: 420,
      autentificare: (p, web) => autentificare(p, web, 'profesor'),
      inainte: async (p) => {
        const [descarcare] = await Promise.all([
          p.waitForEvent('download'),
          p.getByRole('button', { name: 'Descarcă CSV' }).click(),
        ]);
        await descarcare.saveAs('.lucru/' + descarcare.suggestedFilename());
        console.log('descarcat', descarcare.suggestedFilename());
      },
    },
  ],
  13: [
    // interfata construita pentru productie, din containerul estudent-app-web (nginx): fara eticheta de mediu
    { fisier: '13-docker.png', web: 'http://localhost:8088', pagina: '/studenti/8', inaltime: 520, autentificare },
    // interfata din "npm run dev": antetul cu eticheta VITE_MEDIU
    { fisier: '13-dezvoltare.png', pagina: '/', element: '.antet', autentificare },
  ],
  14: [
    {
      // a sasea incercare gresita pentru acelasi cont, in mai putin de un minut: 429
      fisier: '14-limita.png',
      pagina: '/login',
      inaltime: 460,
      inainte: async (p) => {
        await p.getByLabel('Nume de utilizator').fill('atacator');
        for (let i = 1; i <= 6; i++) {
          await p.getByLabel('Parola').fill('parola-' + i);
          await p.getByRole('button', { name: 'Intră în aplicație' }).click();
          await p.getByRole('alert').waitFor();
          await p.waitForTimeout(150);
        }
        await p.getByText('Prea multe').waitFor();
        await p.evaluate(() => window.scrollTo(0, 0));
      },
    },
    {
      // raportul HTML al ultimei rulari a testelor end-to-end (e2e/playwright-report)
      fisier: '14-raport-e2e.png',
      web: new URL('../../e2e/playwright-report', import.meta.url).href,
      pagina: '/index.html',
      intreaga: true,
    },
  ],
};

const etapa = Number(process.argv[2]);
// al doilea argument (optional): doar captura cu acest nume de fisier
const lista = CAPTURI[etapa]?.filter((c) => !process.argv[3] || c.fisier === process.argv[3]);
if (!lista) throw new Error(`Nu exista capturi pentru etapa ${process.argv[2]}`);

const browser = await porneste();
for (const c of lista) {
  const context = await browser.newContext({
    viewport: { width: c.latime ?? 1200, height: c.inaltime ?? 720 },
    deviceScaleFactor: 1,
    locale: 'ro-RO',
  });
  const pagina = await context.newPage();
  // c.web: alta adresa a interfetei (capitolul 13: aplicatia din Docker, http://localhost:8088)
  const web = c.web ?? WEB;
  if (c.autentificare) await c.autentificare(pagina, web);
  await pagina.goto(web + c.pagina, { waitUntil: 'networkidle' });
  if (c.inainte) await c.inainte(pagina);
  await pagina.waitForTimeout(300);
  const tinta = c.element ? pagina.locator(c.element) : pagina;
  await tinta.screenshot({ path: join(IMG, c.fisier), fullPage: !c.element && c.intreaga });
  console.log('scris', c.fisier);
  await context.close();
}
await browser.close();
