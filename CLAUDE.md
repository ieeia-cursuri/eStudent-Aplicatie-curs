# Aplicația web eStudent (curs) – reguli specifice proiectului

Citește întâi `../CLAUDE.md` (regulile comune) și `PLAN.md` (etapele și deciziile).

## Proiectul
- Repo: `ieeia-cursuri/eStudent-Aplicatie-curs` (public, publicat pe 11.12.2026: vezi PLAN.md, „Publicarea”). Folder local: `D:\ieeia-cursuri\eStudent-Aplicatie-curs`.
- Curs în 14 capitole + `etapa-00` (instalarea de la zero). Fiecare capitol adaugă o funcționalitate care merge și explică, în paralel, un concept NestJS și un concept React/Vite; noțiunile de TypeScript/POO apar în casete **Observație**.
- Domeniul: studenții și notele unei facultăți. Tabelele au numele din cursul „Baze de date și limbajul SQL” (schema STUD), traduse în PostgreSQL în `sql/`.
- Proiect independent: baza se creează din `sql/` prin initdb, la prima pornire a containerului.

## Tehnologii
Node.js 24, NestJS 12 (TypeScript 6 în `api/`), Prisma 7, React 19, Vite 8 (TypeScript 7 în `web/`), React Router 8, TanStack Query 5, Recharts 3, Vitest 4 + Supertest + Testing Library, Playwright (capturi și testele E2E), PostgreSQL 18 în Docker.

## Structura (monorepo)
`sql/`, `api/`, `web/`, `docker-compose.yml`, plus `docs/` (lecțiile `NN-*.md`), `tests/`, `scripts/`, `word/`, `model/`.

## Comenzi
- Baza de lucru: `docker compose up -d db` (container `estudent-app-db`, port `127.0.0.1:5440`).
- Teste: `node tests/ruleaza.mjs` (Docker pornit). Baza de test: `estudent-app-test`, port `127.0.0.1:55440`.
- Word: `powershell -ExecutionPolicy Bypass -File scripts/genereaza-word.ps1` → `word/eStudent-Aplicatie-curs.docx`.
- Capturi: `node scripts/capturi/capturi.mjs <etapa>` (API și interfața pornite).

## Convenții
- Lecțiile: casete GitHub `[!NOTE]` (Observație: TypeScript/POO), `[!WARNING]` (Atenție), `[!TIP]` (Sfat), `[!IMPORTANT]` (Obiectivele lucrării).
- Concepte: `## N.k Titlu`, apoi `### Teorie`, `### În proiect`, `### Rezultat`. Răspunsurile la întrebări sunt în `<details>`.
- Rezultatele și capturile din lecții provin din rulări reale.
- Comentariile din cod: română fără diacritice. Identificatorii: engleză. Tabelele, coloanele și modelele Prisma: numele din baza de date. Rutele API: română (`/api/studenti`).
- Fără adresa de email a autorului și fără căi personale (`C:\Users\...`) în conținutul public.
