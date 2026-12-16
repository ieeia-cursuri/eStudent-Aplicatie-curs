# Aplicația web eStudent – curs

Gestiunea studenților și a notelor unei facultăți, construită pas cu pas cu **NestJS** (serverul) și **React + Vite** (interfața), în **TypeScript**, pe o bază de date **PostgreSQL** pornită în **Docker**.

Cursul are 14 capitole. Fiecare capitol se termină cu o funcționalitate nouă care merge și explică, în paralel, un concept NestJS și un concept React/Vite. Fiecare etapă are o etichetă Git (`etapa-00` … `etapa-14`): codul exact de la sfârșitul capitolului și lecția. Funcționalitățile se verifică pornind aplicația; testarea automată are capitolul ei, 14.

📖 **Citește cursul online:** [ieeia-cursuri.github.io/eStudent-Aplicatie-curs](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/) (lecțiile, cu căutare).

## Cerințe

- Git, Node.js 24 LTS, Docker Desktop, Visual Studio Code (instalarea pas cu pas: [lecția 0](docs/00-introducere.md)).

## Pornirea

```powershell
git clone https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs.git
cd eStudent-Aplicatie-curs
git checkout etapa-00          # sau etapa-NN, capitolul dorit
docker compose up -d db        # baza de date: containerul estudent-app-db, portul 5440
```

La prima pornire, baza `estudent` se creează și se populează singură din scripturile `baza-si-teste/sql/`.

Din capitolul 2, serverul are nevoie de fișierul `api/.env` (adresa bazei de date; din capitolul 9, și cheia `JWT_SECRET`). Se creează o dată, din model:

```powershell
copy api\.env.example api\.env
```

O bază creată înainte de capitolul 9 primește tabela utilizatorilor cu
`docker exec estudent-app-db psql -U postgres -d estudent -f /docker-entrypoint-initdb.d/04_utilizatori.sql`.
Conturile de laborator (`secretariat`, `profesor`, `ioana.andries`) au parola `estudent2026`.
La fel, o bază creată înainte de capitolul 12 primește tabela linkurilor de confirmare cu
`docker exec estudent-app-db psql -U postgres -d estudent -f /docker-entrypoint-initdb.d/05_confirmari_email.sql`.

Din capitolul 12, serverul trimite mailuri prin serviciul web Brevo **doar dacă** `api/.env` are o cheie API
(`BREVO_API_KEY`, creată de fiecare în contul propriu; nu intră niciodată în Git). Fără cheie, linkul de
confirmare apare în fereastra serverului, iar aplicația merge la fel.

Din capitolul 1, proiectul este un monorepo (*npm workspaces*): pachetele serverului, ale interfeței și tipurile comune se instalează o singură dată, din rădăcină:

```powershell
npm install
```

Apoi serverul și interfața se pornesc în două ferestre separate, tot din rădăcină:

```powershell
npm run start:dev -w api       # serverul: http://localhost:3000/api
```

```powershell
npm run dev -w web             # interfața: http://localhost:5173
```

### Toată aplicația în Docker (din capitolul 13)

```powershell
docker compose up -d --build --wait   # baza, serverul și interfața, construite pentru producție
```

Aplicația se deschide la http://localhost:8088 (portul se schimbă cu `WEB_PORT` într-un fișier `.env` lângă `docker-compose.yml`; modelul: `.env.example`, unde se poate pune și cheia Brevo). Prima construire durează câteva minute. Oprirea: `docker compose stop`.

## Testele (capitolul 14)

```powershell
node baza-si-teste/tests/ruleaza.mjs
```

Capitolele 1–13 se verifică pornind aplicația. Testele automate apar în capitolul 14: scriptul pornește o bază de test separată (`estudent-app-test`, portul 55440), rulează testele serverului (unitare și de API) și ale interfeței și oprește baza de test. Testele end-to-end (Playwright, în browser, cu toată aplicația pornită din Docker pe portul 8089) rulează la cerere:

```powershell
cd baza-si-teste/e2e; npm install; npx playwright install chromium; npm test
```

sau `node baza-si-teste/tests/ruleaza.mjs --e2e`. Cu `$env:E2E_BROWSER = 'msedge'` (sau `'chrome'`) se folosește browserul instalat, fără descărcarea Chromium.

## Cuprinsul

| Etapa | Capitolul |
|---|---|
| [`etapa-00`](docs/00-introducere.md) | Introducere: aplicația eStudent și mediul de lucru |
| [`etapa-01`](docs/01-primul-server-si-prima-pagina.md) | Primul server și prima pagină |
| [`etapa-02`](docs/02-structura-facultatii.md) | Structura facultății, din baza de date |
| [`etapa-03`](docs/03-lista-studentilor.md) | Lista studenților: căutare și paginare |
| [`etapa-04`](docs/04-fisa-studentului.md) | Fișa studentului: situația școlară |
| [`etapa-05`](docs/05-formulare.md) | Formulare: student nou și modificarea datelor |
| [`etapa-06`](docs/06-stergere-erori-documentatie.md) | Ștergerea, erorile și documentația API-ului |
| [`etapa-07`](docs/07-catalog.md) | Catalogul: introducerea notelor |
| [`etapa-08`](docs/08-inscrieri.md) | Înscrierea în anul universitar nou |
| [`etapa-09`](docs/09-autentificare.md) | Autentificarea |
| [`etapa-10`](docs/10-roluri.md) | Rolurile: secretariat, profesor, student |
| [`etapa-11`](docs/11-rapoarte.md) | Rapoarte și grafice |
| [`etapa-12`](docs/12-servicii-web.md) | Servicii web: confirmarea adresei de email |
| [`etapa-13`](docs/13-docker.md) | Configurarea și livrarea cu Docker |
| [`etapa-14`](docs/14-securitate-testare.md) | Securitate și testarea aplicației |

## Documentul Word

`word/eStudent-Aplicatie-curs.docx` se generează din lecții (`docs/`) cu pandoc:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/genereaza-word.ps1
```

## Site-ul cursului

Lecțiile se pot citi și ca site: **[ieeia-cursuri.github.io/eStudent-Aplicatie-curs](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/)**. Site-ul are meniu cu lucrările, căutare și, sub titlul fiecărei lecții, butoanele etapei: codul (zip), documentul Word, fișierele de pe GitHub și diferențele față de etapa anterioară. Arată lecțiile de pe ramura `curs` (ultima etapă); codul unei etape anume îl iei de la tag-ul ei.

Site-ul se reconstruiește automat la fiecare push pe ramura `curs` (`.github/workflows/site.yml`), cu [MkDocs](https://www.mkdocs.org/) și tema Material, din aceleași fișiere `docs/*.md` ca documentul Word. Ca să-l vezi local înainte de publicare (opțional, cere Python 3):

```powershell
pip install -r scripts/site-requirements.txt
mkdocs serve        # apoi deschizi http://127.0.0.1:8000/eStudent-Aplicatie-curs/
```

## Ramurile: `main` și `curs`

- `main` și tag-urile `etapa-00` … `etapa-14` conțin **doar aplicația** (codul, scripturile bazei și testele, în `baza-si-teste/`): de acolo pornesc studenții.
- `curs` conține, în plus, lecțiile (`docs/`), documentul Word (`word/`, `model/`), scripturile cursului (`scripts/`), site-ul (`mkdocs.yml`) și planul (`PLAN.md`). Site-ul se construiește din `curs`.
- `main` și tag-urile **se generează** din `curs`, commit cu commit: `node scripts/genereaza-main.mjs`. README-ul de pe `main` este `scripts/main/README.md`. O corectură se face pe `curs`, apoi se generează din nou `main`.

## Structura

```
baza-si-teste/     scripturile bazei de date și, din capitolul 14, testele
  sql/             schema, datele, contul aplicației (rulate la prima pornire a bazei)
  tests/           baza de test și scriptul ruleaza.mjs (capitolul 14)
  e2e/             testele end-to-end cu Playwright, proiect npm separat (capitolul 14)
api/               serverul NestJS (din capitolul 1)
web/               interfața React + Vite (din capitolul 1)
shared/            tipurile comune serverului și interfeței, doar tipuri (din capitolul 1)
package.json       rădăcina monorepo-ului: "workspaces": ["api", "web", "shared"]
docker-compose.yml serviciile Docker

doar pe ramura curs:
docs/              lecțiile, câte un fișier Markdown pe capitol
scripts/           generatorul documentului Word, al ramurii main și instrumentul de capturi
model/             modelul Word (stilurile)
word/              documentul Word generat
mkdocs.yml         site-ul cursului
```
