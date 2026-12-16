# Aplicația web eStudent (curs) – reguli specifice proiectului

Citește întâi `../CLAUDE.md` (regulile comune) și `PLAN.md` (etapele și deciziile).

## Proiectul
- Repo: `ieeia-cursuri/eStudent-Aplicatie-curs` (public, publicat pe 11.12.2026: vezi PLAN.md, „Publicarea”). Folder local: `D:\ieeia-cursuri\eStudent-Aplicatie-curs`.
- Curs în 14 capitole + `etapa-00` (instalarea de la zero). Fiecare capitol adaugă o funcționalitate care merge și explică, în paralel, un concept NestJS și un concept React/Vite; noțiunile de TypeScript/POO apar în casete **Observație**.
- Domeniul: studenții și notele unei facultăți. Tabelele au numele din cursul „Baze de date și limbajul SQL” (schema STUD), traduse în PostgreSQL în `baza-si-teste/sql/`.
- Proiect independent: baza se creează din `baza-si-teste/sql/` prin initdb, la prima pornire a containerului.

## Tehnologii
Node.js 24, NestJS 12 (TypeScript 6 în `api/`), Prisma 7, React 19, Vite 8 (TypeScript 7 în `web/`), React Router 8, TanStack Query 5, Recharts 3, PostgreSQL 18 în Docker. Doar în capitolul 14: Vitest 4 + Supertest + Testing Library și Playwright (testele E2E). Playwright servește și la capturi (`scripts/capturi/`).

## Structura (monorepo) și ramurile
- Aplicația: `api/`, `web/`, `shared/` (npm workspaces, din capitolul 1), `baza-si-teste/` (`sql/`; din capitolul 14, `tests/` și `e2e/`), `docker-compose.yml`.
- Cursul, doar pe ramura `curs`: `docs/` (lecțiile `NN-*.md`), `scripts/`, `word/`, `model/`, `mkdocs.yml`, `PLAN.md`, `CLAUDE.md`, `.github/workflows/site.yml`.

## Excepție de la regulile comune: `main` doar cu aplicația, generat din `curs` (16.12.2026; PLAN.md, decizia 17)
- Se lucrează **doar pe ramura `curs`** (`git switch curs`), câte un commit pe etapă. `main` și tag-urile `etapa-NN` conțin doar aplicația și **nu se editează de mână**: se generează cu `node scripts/genereaza-main.mjs` (determinist; refuză dacă `main` este scoasă într-un folder). README-ul de pe `main` este `scripts/main/README.md`; README-ul de pe `curs` este pagina de start a site-ului.
- Site-ul se construiește din `curs` (`site.yml` rulează la push pe `curs`). Legăturile din lecții spre fișiere din afara `docs/` duc la `blob/main/…`: doar spre fișiere care există pe `main`.
- „Fă etapa N” / o corectură: commit nou pe `curs`, apoi `node scripts/genereaza-main.mjs`, apoi `git push origin curs main --follow-tags` (push normal: commit-urile vechi se generează identic). Release-ul: documentul Word și lecția se iau din commit-ul etapei de pe `curs` (tag-urile nu au `word/` și `docs/`). Tag-urile publicate nu se mută.

## Comenzi
- Pachetele: `npm install` o singură dată, din rădăcină (un singur `package-lock.json`); comenzile pe proiect cu `-w`: `npm run start:dev -w api`, `npm run dev -w web`, `npm install <pachet> -w api`. `baza-si-teste/e2e/` este proiect separat (`cd baza-si-teste/e2e; npm install`).
- Baza de lucru: `docker compose up -d db` (container `estudent-app-db`, port `127.0.0.1:5440`).
- Teste (există doar de la `etapa-14`): `node baza-si-teste/tests/ruleaza.mjs` (Docker pornit; `--e2e` pentru Playwright). Baza de test: `estudent-app-test`, port `127.0.0.1:55440`.
- Word: `powershell -ExecutionPolicy Bypass -File scripts/genereaza-word.ps1` → `word/eStudent-Aplicatie-curs.docx`.
- Capturi: `node scripts/capturi/capturi.mjs <etapa>` (API și interfața pornite).

## Convenții
- `shared/` (`@estudent/shared`): doar tipuri (`interface`, `type`), importate numai cu `import type`; fără funcții, clase, `enum`, constante, DTO-uri cu decoratori sau tipuri Prisma. DTO-urile serverului declară `implements` tipul comun.
- Lecțiile: casete GitHub `[!NOTE]` (Observație: TypeScript/POO), `[!WARNING]` (Atenție), `[!TIP]` (Sfat), `[!IMPORTANT]` (Obiectivele lucrării).
- Concepte: `## N.k Titlu`, apoi `### Teorie`, `### În proiect`, `### Rezultat`. Răspunsurile la întrebări sunt în `<details>`.
- Rezultatele și capturile din lecții provin din rulări reale.
- Comentariile din cod: română fără diacritice. Identificatorii: engleză. Tabelele, coloanele și modelele Prisma: numele din baza de date. Rutele API: română (`/api/studenti`).
- Fără adresa de email a autorului și fără căi personale (`C:\Users\...`) în conținutul public.

## Excepție de la regulile comune: testele
La cererea titularului (15.12.2026), cursul construiește o aplicație demonstrativă, nu una de producție:
- capitolele 0–13 **nu au teste** (niciun fișier de test, nicio dependență sau configurare de test, niciun `npm test` în lecții); regula comună „la tag-ul N trec testele etapelor 0..N” nu se aplică;
- în lecțiile 0–13, „Testează” se numește „Rulează și verifică” (aplicația pornită, browser, `curl.exe`, Swagger, `psql`), iar „Lucrează singur” se verifică pornind aplicația și cu `git diff etapa-NN etapa-(NN+1)`;
- capitolul 14, „Securitate și testarea aplicației”, păstrează securitatea întreagă (14.1–14.3) și are toată testarea: teoria, piramida, mock/fake și 13 teste demonstrative, explicate pe larg (PLAN.md, decizia 10);
- CI (`.github/workflows/teste.yml`) rulează doar pe `main`;
- verificarea internă a fiecărei etape (build `api`/`web`, `lint`, pornirea pe o bază nouă, cererile HTTP) se face în afara repository-ului (`.lucru/`) și nu se comite.
