# Aplicația web eStudent – curs

Gestiunea studenților și a notelor unei facultăți, construită pas cu pas cu **NestJS** (serverul) și **React + Vite** (interfața), în **TypeScript**, pe o bază de date **PostgreSQL** pornită în **Docker**.

Cursul are 14 capitole. Fiecare capitol se termină cu o funcționalitate nouă care merge și explică, în paralel, un concept NestJS și un concept React/Vite. Fiecare etapă are o etichetă Git (`etapa-00` … `etapa-14`): codul exact de la sfârșitul capitolului, lecția și testele.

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

La prima pornire, baza `estudent` se creează și se populează singură din scripturile `sql/`.

Din capitolul 2, serverul are nevoie de fișierul `api/.env` (adresa bazei de date; din capitolul 9, și cheia `JWT_SECRET`). Se creează o dată, din model:

```powershell
copy api\.env.example api\.env
```

O bază creată înainte de capitolul 9 primește tabela utilizatorilor cu
`docker exec estudent-app-db psql -U postgres -d estudent -f /docker-entrypoint-initdb.d/04_utilizatori.sql`.
Conturile de laborator (`secretariat`, `profesor`, `ioana.andries`) au parola `estudent2026`.

Din capitolul 1, serverul și interfața se pornesc în două ferestre separate:

```powershell
cd api; npm install; npm run start:dev     # serverul: http://localhost:3000/api
```

```powershell
cd web; npm install; npm run dev           # interfața: http://localhost:5173
```

### Toată aplicația în Docker (din capitolul 13)

```powershell
docker compose up -d --build --wait   # baza, serverul și interfața, construite pentru producție
```

Aplicația se deschide la http://localhost:8088 (portul se schimbă cu `WEB_PORT` într-un fișier `.env` lângă `docker-compose.yml`; modelul: `.env.example`). Prima construire durează câteva minute. Oprirea: `docker compose stop`.

## Testele

```powershell
node tests/ruleaza.mjs
```

Scriptul pornește o bază de test separată (`estudent-app-test`, portul 55440), rulează toate testele etapei și oprește baza de test.

Din capitolul 14, testele end-to-end (Playwright, în browser, cu toată aplicația pornită din Docker pe portul 8089) rulează la cerere:

```powershell
cd e2e; npm install; npx playwright install chromium; npm test
```

sau `node tests/ruleaza.mjs --e2e`. Cu `$env:E2E_BROWSER = 'msedge'` se folosește Edge-ul instalat, fără descărcarea Chromium.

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
| [`etapa-12`](docs/12-import-export.md) | Importul și exportul datelor |
| [`etapa-13`](docs/13-docker.md) | Configurarea și livrarea cu Docker |
| [`etapa-14`](docs/14-securitate-e2e.md) | Securitate și testarea end-to-end |

## Documentul Word

`word/eStudent-Aplicatie-curs.docx` se generează din lecții (`docs/`) cu pandoc:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/genereaza-word.ps1
```

## Site-ul cursului

Lecțiile se pot citi și ca site: **[ieeia-cursuri.github.io/eStudent-Aplicatie-curs](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/)**. Site-ul are meniu cu lucrările, căutare și, sub titlul fiecărei lecții, butoanele etapei: codul (zip), documentul Word, fișierele de pe GitHub și diferențele față de etapa anterioară. Arată conținutul ultimei etape (`main`); codul unei etape anume îl iei de la tag-ul ei.

Site-ul se reconstruiește automat la fiecare push pe `main` (`.github/workflows/site.yml`), cu [MkDocs](https://www.mkdocs.org/) și tema Material, din aceleași fișiere `docs/*.md` ca documentul Word. Ca să-l vezi local înainte de publicare (opțional, cere Python 3):

```powershell
pip install -r scripts/site-requirements.txt
mkdocs serve        # apoi deschizi http://127.0.0.1:8000/eStudent-Aplicatie-curs/
```

## Structura

```
sql/              scripturile bazei de date (schema, datele, contul aplicației)
api/              serverul NestJS (din capitolul 1)
web/              interfața React + Vite (din capitolul 1)
docs/             lecțiile, câte un fișier Markdown pe capitol
tests/            testele: structura, baza de date; ruleaza.mjs le pornește pe toate
scripts/          generatorul documentului Word, instrumentul de capturi
model/            modelul Word (stilurile)
word/             documentul Word generat
docker-compose.yml  serviciile Docker
```
