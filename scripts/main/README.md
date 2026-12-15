# Aplicația web eStudent – curs

Gestiunea studenților și a notelor unei facultăți, construită pas cu pas cu **NestJS** (serverul) și **React + Vite** (interfața), în **TypeScript**, pe o bază de date **PostgreSQL** pornită în **Docker**.

Aici este **codul aplicației**, etapă cu etapă. Cursul are 14 capitole; fiecare se termină cu o funcționalitate nouă care merge. Fiecare etapă are o etichetă Git (tag-ul `etapa-00` … `etapa-14`) cu codul exact de la sfârșitul capitolului.

- 📖 **Lecțiile:** pe site-ul cursului, [ieeia-cursuri.github.io/eStudent-Aplicatie-curs](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/) (cu căutare; sub titlul fiecărei lecții sunt butoanele etapei: codul, documentul Word, diferențele).
- 📦 **Codul unei etape (zip) și documentul Word:** pagina [Releases](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/releases), la etapa dorită (de exemplu [`etapa-00`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/releases/tag/etapa-00)).

## Cerințe

- Git, Node.js 24 LTS, Docker Desktop, Visual Studio Code (instalarea pas cu pas: [lecția 0](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/00-introducere/)).

## Pornirea

```powershell
git clone https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs.git
cd eStudent-Aplicatie-curs
git checkout etapa-00          # sau etapa-NN, capitolul dorit
docker compose up -d db        # baza de date: containerul estudent-app-db, portul 5440
```

Ca să lucrezi pe cod, fă-ți o ramură proprie pornind de la etapa dorită: `git switch -c lucrul-meu etapa-00` (lecția 0, secțiunea 0.5, explică de ce).

La prima pornire, baza `estudent` se creează și se populează singură din scripturile `baza-si-teste/sql/`.

## Cuprinsul

| Etapa (codul) | Capitolul (lecția) |
|---|---|
| [`etapa-00`](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/tree/etapa-00) | [Introducere: aplicația eStudent și mediul de lucru](https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/00-introducere/) |

## Structura

```
baza-si-teste/     scripturile bazei de date și, din capitolul 14, testele
  sql/             schema, datele, contul aplicației (rulate la prima pornire a bazei)
docker-compose.yml serviciile Docker
```
