# Aplicația web eStudent – curs

Gestiunea studenților și a notelor unei facultăți, construită pas cu pas cu **NestJS** (serverul) și **React + Vite** (interfața), în **TypeScript**, pe o bază de date **PostgreSQL** pornită în **Docker**.

Aici este **codul aplicației**, etapă cu etapă. Cursul are 14 capitole; fiecare se termină cu o funcționalitate nouă care merge. Fiecare etapă are o etichetă Git (tag-ul `etapa-00` … `etapa-14`) cu codul exact de la sfârșitul capitolului.

- 📖 **Lecțiile:** pe site-ul cursului, [ieeia-cursuri.github.io/eStudent-Aplicatie-curs](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/) (cu căutare; sub titlul fiecărei lecții sunt butoanele etapei: codul, documentul Word, diferențele).
- 📦 **Codul unei etape (zip) și documentul Word:** pagina [Releases](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/releases), la etapa dorită (de exemplu [`etapa-14`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/releases/tag/etapa-14)).
- 🔍 **Ce s-a schimbat de la o etapă la alta:** în browser, de exemplu [`etapa-13...etapa-14`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/compare/etapa-13...etapa-14), sau cu `git diff etapa-13 etapa-14`.

## Cerințe

- Git, Node.js 24 LTS, Docker Desktop, Visual Studio Code (instalarea pas cu pas: [lecția 0](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/00-introducere/)).

## Pornirea

```powershell
git clone https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs.git
cd eStudent-Aplicatie-curs
git checkout etapa-00          # sau etapa-NN, capitolul dorit
docker compose up -d db        # baza de date: containerul estudent-app-db, portul 5440
```

Ca să lucrezi pe cod, fă-ți o ramură proprie pornind de la etapa dorită: `git switch -c lucrul-meu etapa-14` (lecția 0, secțiunea 0.5, explică de ce).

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

| Etapa (codul) | Capitolul (lecția) |
|---|---|
| [`etapa-00`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-00) | [Introducere: aplicația eStudent și mediul de lucru](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/00-introducere/) |
| [`etapa-01`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-01) | [Primul server și prima pagină](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/01-primul-server-si-prima-pagina/) |
| [`etapa-02`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-02) | [Structura facultății, din baza de date](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/02-structura-facultatii/) |
| [`etapa-03`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-03) | [Lista studenților: căutare și paginare](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/03-lista-studentilor/) |
| [`etapa-04`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-04) | [Fișa studentului: situația școlară](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/04-fisa-studentului/) |
| [`etapa-05`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-05) | [Formulare: student nou și modificarea datelor](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/05-formulare/) |
| [`etapa-06`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-06) | [Ștergerea, erorile și documentația API-ului](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/06-stergere-erori-documentatie/) |
| [`etapa-07`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-07) | [Catalogul: introducerea notelor](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/07-catalog/) |
| [`etapa-08`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-08) | [Înscrierea în anul universitar nou](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/08-inscrieri/) |
| [`etapa-09`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-09) | [Autentificarea](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/09-autentificare/) |
| [`etapa-10`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-10) | [Rolurile: secretariat, profesor, student](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/10-roluri/) |
| [`etapa-11`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-11) | [Rapoarte și grafice](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/11-rapoarte/) |
| [`etapa-12`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-12) | [Servicii web: confirmarea adresei de email](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/12-servicii-web/) |
| [`etapa-13`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-13) | [Configurarea și livrarea cu Docker](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/13-docker/) |
| [`etapa-14`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-14) | [Securitate și testarea aplicației](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/14-securitate-testare/) |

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
```
