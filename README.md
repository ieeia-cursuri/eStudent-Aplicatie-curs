# Aplicația web eStudent – curs

Gestiunea studenților și a notelor unei facultăți, construită pas cu pas cu **NestJS** (serverul) și **React + Vite** (interfața), în **TypeScript**, pe o bază de date **PostgreSQL** pornită în **Docker**.

Cursul are 14 capitole. Fiecare capitol se termină cu o funcționalitate nouă care merge și explică, în paralel, un concept NestJS și un concept React/Vite. Fiecare etapă are o etichetă Git (`etapa-00` … `etapa-14`): codul exact de la sfârșitul capitolului, lecția și testele.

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

## Testele

```powershell
node tests/ruleaza.mjs
```

Scriptul pornește o bază de test separată (`estudent-app-test`, portul 55440), rulează toate testele etapei și oprește baza de test.

## Cuprinsul

| Etapa | Capitolul |
|---|---|
| [`etapa-00`](docs/00-introducere.md) | Introducere: aplicația eStudent și mediul de lucru |

## Documentul Word

`word/eStudent-Aplicatie-curs.docx` se generează din lecții (`docs/`) cu pandoc:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/genereaza-word.ps1
```

## Structura

```
sql/              scripturile bazei de date (schema, datele, contul aplicației)
docs/             lecțiile, câte un fișier Markdown pe capitol
tests/            testele: structura, baza de date; ruleaza.mjs le pornește pe toate
scripts/          generatorul documentului Word, instrumentul de capturi
model/            modelul Word (stilurile)
word/             documentul Word generat
docker-compose.yml  serviciile Docker
```
