# Planul cursului „Aplicația web eStudent”

Gestiunea studenților și a notelor unei facultăți, construită pas cu pas cu **NestJS** (serverul) și **React + Vite** (interfața), în **TypeScript**.
Cursul are 14 capitole. Fiecare capitol se termină cu o funcționalitate nouă, care merge, și explică în paralel un concept NestJS și un concept React/Vite. Noțiunile de TypeScript și de programare orientată pe obiecte (POO) folosite în capitol sunt explicate pe scurt în casete **Observație**.
`etapa-00` instalează totul de la zero (Docker, PostgreSQL, Node.js, Git, VS Code) și creează baza de date, ca să poată fi predat independent de alte cursuri.
Nivelul: mediu, pentru studenți aflați la început cu programarea.

## Etapele

| Etapa | Funcționalitatea care merge | Concept NestJS | Concept React / Vite | Observații TypeScript / POO |
|---|---|---|---|---|
| `etapa-00` | Baza `estudent` pornită în Docker, interogată cu `psql` | – (arhitectura client–server, HTTP, JSON) | – | – |
| `etapa-01` | Pagina de start eStudent și ruta `GET /api/stare` | module, controlere, rute, `main.ts` | proiectul Vite, componente, JSX, props, proxy | tipuri de bază, `interface`, module ES, decoratori |
| `etapa-02` | Pagina de start arată structura facultății (domenii → specializări → grupe) din PostgreSQL | provideri, servicii, injectarea dependențelor; Prisma (`db pull`, client) | `useState`, `useEffect`, `fetch`, liste și `key` | clase, constructor, `private readonly`, `async`/`await`, `Promise<T>` |
| `etapa-03` | Lista studenților, cu căutare după nume și paginare | parametri de interogare (`@Query`), pipe-uri (`ParseIntPipe`, `DefaultValuePipe`) | React Router: rute, `Layout` cu `Outlet`, `NavLink`, `useSearchParams` | tipuri uniune, parametri opționali, `Record<K,V>` |
| `etapa-04` | Fișa studentului: datele, înscrierile pe ani, notele și media ponderată | parametri de rută (`@Param`), excepții HTTP (`NotFoundException`), relații Prisma (`include`) | `useParams`, compunerea componentelor, afișarea condiționată | `?.` și `??`, `reduce`, tipuri utilitare (`Pick`, `Omit`) |
| `etapa-05` | Formularele „Student nou” și „Modifică” | DTO-uri, `class-validator`, `ValidationPipe`, `POST`/`PATCH` | formulare controlate, evenimente, `useNavigate` | clase ca DTO, decoratori cu parametri, `Partial<T>`, tipul `unknown` |
| `etapa-06` | Ștergerea studentului, mesaje clare pentru erori, documentația `/api/docs` | filtre de excepții (erorile Prisma → 409/404), Swagger (OpenAPI) | TanStack Query: `useQuery`, `useMutation`, invalidarea cache-ului | `implements`, clase de eroare proprii (`extends Error`), `instanceof` |
| `etapa-07` | Catalogul: profesorul alege grupa și disciplina și introduce notele | logica de business în servicii; teste unitare cu mock-uri (`Test.createTestingModule`) | liste de selecție dependente, tabel editabil; testele componentelor (Testing Library) | `Map`, funcții pure, `async` în teste |
| `etapa-08` | Înscrierea studenților în anul universitar nou (toți sau niciunul) | tranzacții (`$transaction`), tipuri mapate (`PickType`) | componente reutilizabile cu `children` (fereastra de dialog), ridicarea stării | generice (`<T>`), `Set<number>` |
| `etapa-09` | Autentificarea: pagina de login, rute protejate | JWT, gărzi (`CanActivate`), decoratorul `@Public()`, parole cu bcrypt | Context (`createContext`, `useContext`), rute protejate | `interface` pentru datele din token, `localStorage` |
| `etapa-10` | Roluri: secretariat, profesor, student („Situația mea”) | autorizarea pe roluri: `@Roles()`, `Reflector`, decoratorul `@CurrentUser()` | interfața în funcție de rol, meniuri condiționate | `enum` față de tipurile literale, `as const` |
| `etapa-11` | Rapoarte și grafice: medii pe grupe, distribuția notelor, promovabilitatea | agregări Prisma (`groupBy`) și SQL scris de mână (`$queryRaw`, sigur la injecție) | grafice cu Recharts, `useMemo` | tupluri, `satisfies` |
| `etapa-12` | Importul studenților dintr-un fișier CSV și exportul catalogului | interceptoare (`FileInterceptor`, un interceptor propriu), `StreamableFile` | `<input type="file">`, `FormData`, descărcarea cu `Blob`, `useRef` | `Buffer`, tipul `File` |
| `etapa-13` | Toată aplicația pornește cu o comandă: `docker compose up` | configurarea (`ConfigModule`, validarea variabilelor de mediu), verificarea stării | variabile de mediu Vite (`import.meta.env`), build de producție, nginx | `readonly`, tipuri pentru configurare |
| `etapa-14` | Securitate și testarea end-to-end: limitarea încercărilor de login, scenariul complet în browser | middleware, `@nestjs/throttler`, antete de securitate | teste E2E cu Playwright, accesibilitatea formularelor | – |

Stare:

- [x] `etapa-00` – Instalarea mediului de lucru și baza de date eStudent
- [x] `etapa-01` – Primul server și prima pagină
- [x] `etapa-02` – Structura facultății, din baza de date
- [x] `etapa-03` – Lista studenților: căutare și paginare
- [x] `etapa-04` – Fișa studentului: situația școlară
- [x] `etapa-05` – Formulare: student nou și modificarea datelor
- [x] `etapa-06` – Ștergerea, erorile și documentația API-ului
- [x] `etapa-07` – Catalogul: introducerea notelor
- [x] `etapa-08` – Înscrierea în anul universitar nou
- [x] `etapa-09` – Autentificarea
- [x] `etapa-10` – Roluri: secretariat, profesor, student
- [x] `etapa-11` – Rapoarte și grafice
- [x] `etapa-12` – Importul și exportul datelor
- [x] `etapa-13` – Configurarea și livrarea cu Docker
- [x] `etapa-14` – Securitate și testarea end-to-end

## Decizii (2026-12-10)

Toate deciziile au fost confirmate de titular pe 11.12.2026.

1. **Numele repo-ului:** `ieeia-cursuri/eStudent-Aplicatie-curs`, la fel ca folderul local.
2. **Publicarea (confirmată pe 11.12.2026):** cursul s-a construit local (câte un commit și un tag adnotat `etapa-NN` pe etapă), apoi, după confirmarea titularului, s-a publicat: repo-ul public `ieeia-cursuri/eStudent-Aplicatie-curs`, push cu toate tag-urile, câte un release pentru fiecare tag (cu documentul Word de la acel tag) și rândul din catalogul organizației.
3. **Proiect independent.** Repo-ul conține de la `etapa-00` scripturile bazei:
   - `sql/01_schema.sql` – cele 9 tabele ale schemei STUD din cursul de baze de date (Anexa A), traduse din Oracle în PostgreSQL. Numele tabelelor, coloanelor și constrângerilor sunt păstrate, ca studenții care urmează ambele cursuri să recunoască baza;
   - `sql/02_date.sql` – aceleași date (Anexa B): 20 de studenți, 6 grupe, 11 discipline, 35 de înscrieri, 65 de note;
   - `sql/03_utilizator_aplicatie.sql` – contul `estudent_app`, cu drepturi doar pe date (principiul privilegiului minim).

   `docker-compose.yml` montează `sql/` în `/docker-entrypoint-initdb.d`: baza se creează și se populează singură la prima pornire. Scripturile noi apar în capitolele care le folosesc (de exemplu `04_utilizatori.sql` în capitolul 9).
4. **Docker:** containerul de lucru `estudent-app-db` (port `127.0.0.1:5440`, configurabil cu `DB_PORT`), volumul `estudent-app-date`, proiectul Compose `estudent-app`. Testele folosesc o bază separată, `estudent-app-test` (port `127.0.0.1:55440`, date în memorie). Porturile 5432 și 5435 sunt ocupate pe calculatorul autorului de alte proiecte.
5. **Structura (monorepo):** `api/` (NestJS), `web/` (Vite + React), `sql/`, `docker-compose.yml` în rădăcină. Este o abatere de la structura comună `src/`, ca la HealthMonitor: serverul și interfața sunt două proiecte npm separate, iar studentul le vede unul lângă altul.
6. **ORM-ul: Prisma 7** (7.10.1), în varianta *database-first*: baza este creată de scripturile SQL, iar `prisma db pull` generează schema Prisma din ea. Este continuarea firească a ultimului capitol din cursul de baze de date (21.6, „Prisma”). Prisma 8 este încă în test (`8.0.0-rc`), deci rămânem la 7. Modelele Prisma păstrează numele tabelelor (`studenti`, `note`).
7. **Versiunile** (verificate cu `npm view`, 10.12.2026): Node.js 24 LTS, `@nestjs/cli` 12.0.15 / `@nestjs/core` 12.6.3, Prisma 7.10.1, React 19.3, Vite 8.4, `create-vite` 9.4, React Router 8.5, TanStack Query 5.108, Recharts 3.11, Playwright 1.66, PostgreSQL 18.
   - `api/` rămâne la TypeScript 6, fixat de generatorul NestJS 12; `web/` are TypeScript 7, din șablonul Vite.
   - Vitest 4 în ambele proiecte, ca în generatorul NestJS (Vitest 5 a apărut, dar generatorul NestJS 12 instalează 4).
8. **Denumirile:** identificatorii din cod sunt în engleză (`StudentsService`, `findAll`, `StudentsPage`), conform regulii comune. Tabelele, coloanele și câmpurile JSON păstrează numele din baza de date (`nume_student`). Rutele API și textele interfeței sunt în română (`/api/studenti`). **(confirmată pe 11.12.2026)**
9. **Generatorul NestJS 12** adaugă `@nestjs/observe` (telemetrie către un serviciu extern) și `@nestjs/mau` (publicare), plus instrucțiuni pentru asistenți AI (`AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/`). Le scoatem în capitolul 1 și explicăm de ce; `.gitignore` exclude fișierele asistenților.
10. **Testele:** `node tests/ruleaza.mjs`, un singur script Node, fără dependențe, pe toate sistemele:
    - testele de structură (`tests/structura/*.test.mjs`, `node:test`): fișierele etapei și structura lecțiilor;
    - baza de test `estudent-app-test`, creată din `sql/`, cu verificările `tests/db/*.sql`;
    - `npm test` în `api/`: verificarea tipurilor, teste unitare (Vitest) și teste e2e pe baza de test (Vitest + Supertest);
    - `npm test` în `web/`: verificarea tipurilor și testele componentelor (Vitest + jsdom + Testing Library, cu `fetch` simulat);
    - din capitolul 14: scenariul complet în browser (Playwright), cu `npm test` în `e2e/` sau `node tests/ruleaza.mjs --e2e`; fără `--e2e`, scriptul (și CI-ul) nu le rulează, pentru că pornesc toată aplicația din Docker.
11. **CI:** GitHub Actions (`.github/workflows/teste.yml`) rulează același script la fiecare push și la tag-urile `etapa-*`.
12. **Documentul Word (confirmată pe 11.12.2026):** cursul nu are un model Word propriu. Folosim o copie a modelului cursului de baze de date (`model/eStudent-Aplicatie-curs.docx`, copiat din `eStudent-DataBase-curs.docx`): aceleași stiluri, casete și pagina de gardă, ca la eLibrary-Aplicatie. Scriptul schimbă textele de pe pagina de gardă (`scripts/word.lua`) și antetul („Aplicația web eStudent · Note de curs”). Metoda: pandoc + `--reference-doc` + filtrul Lua. Dacă titularul dă un model propriu, se înlocuiește doar fișierul din `model/`.
13. **Capturile de ecran** din lecții sunt reale: `scripts/capturi/capturi.mjs` deschide interfața în Chromium (Playwright), pe baza de lucru, și salvează imaginile în `docs/img/`. Instrumentul este al autorului, nu face parte din curs.
14. **Parolele de laborator** sunt în repo (regula comună o permite pentru laborator): `postgres` (administrare), `estudent_app_parola` (contul aplicației), conturile de test din capitolul 9. `.env` nu intră în Git; există `.env.example`.
15. **Exercițiile „Lucrează singur”** cer o parte din etapa următoare; soluția este tag-ul următor și testele lui. Întrebările de verificare au răspunsurile în `<details>`.

## Corecturi și note

- Capitolul 1: generatorul NestJS 12 adaugă `@nestjs/observe`, `@nestjs/mau` și fișierele asistenților AI (decizia 9); lecția arată cum se scot. Exemplul „Hello World” (`app.controller/service`) este șters.
- Capitolul 2: `prisma init` 7.10 creează `prisma7.config.ts` (nu `prisma.config.ts`) și, ca Nest CLI, instrucțiuni pentru asistenți AI (`.claude/`, `.windsurf/`, `.agents/`, `skills-lock.json`), excluse din Git. Generatorul are `importFileExtension = "js"` (modulele ES din NestJS). `pretest`/`prebuild` rulează `prisma generate`, pentru că `src/generated/` nu este în Git.
- Capitolul 2: Vitest are `hookTimeout`/`testTimeout` de 30 s în `api/`: pe calculatorul autorului, imediat după o repornire, crearea primului modul de test a depășit limita implicită de 10 s.
- Capitolul 2: instalarea pachetului `prisma` a durat 8 minute pe calculatorul autorului și s-a blocat cât timp serverul NestJS rula în modul `--watch` (fișiere blocate în `node_modules` pe Windows). Lecția nu o menționează încă; de verificat pe calculatoarele din laborator.
- Capitolul 3: antetul s-a mutat din `App.tsx` în `components/Layout.tsx`; testul de structură al capitolului 1 acceptă ambele locuri. Căutarea ține cont de diacritice („andries” nu găsește „Andrieș”); lecția o spune, fără extensia `unaccent`.
- Capitolul 5: `ValidationPipe` global **fără** `transform: true`. Cu `transform`, pipe-ul global transformă `?pagina=abc` în `NaN` înaintea lui `DefaultValuePipe`, care înlocuiește `NaN` cu valoarea implicită: cererea greșită primea `200` în loc de `400`. `stopAtFirstError` dă un singur mesaj pe câmp; decoratorii se verifică de jos în sus, deci regula de bază (`@IsNotEmpty`) este ultima.
- Capitolul 5: testele e2e rulează pe rând (`fileParallelism: false`), pentru că testele care creează studenți schimbă numărul de studenți văzut de testul listei. Testele șterg ce au creat.
- Capitolul 5: un număr matricol sau un email duplicat dă încă `500`; lecția o spune, iar capitolul 6 îl transformă în `409`.
- Capitolul 8: salvarea catalogului (capitolul 7) a trecut într-o tranzacție, cum anunța avertismentul din lecția 7. Regula „un student, o înscriere pe an” o păzește constrângerea `uk_stud_grupe_an`, nu o verificare în cod (cursa dintre verificare și scriere); captura refuzului simulează o a doua secretară cu o cerere `fetch`. Fereastra de dialog este un `div` cu `role="dialog"`, nu elementul `<dialog>` (jsdom din teste nu are `showModal`). Exercițiul 2 promite pentru capitolul 9 `sql/04_utilizatori.sql` și `POST /api/autentificare`.
- Capitolul 9 **(confirmată pe 11.12.2026)**: autentificarea este scrisă de mână (garda `AuthGuard` cu `CanActivate`, `@nestjs/jwt`, `bcryptjs`), ca să se vadă gărzile, metadatele și `Reflector`, folosite și în capitolul 10. NestJS 12 are pachetele oficiale `@nestjs/authentication` și `@nestjs/authorization`; lecția le recomandă pentru aplicațiile reale (caseta Sfat). Alternativa: capitolele 9–10 rescrise cu ele. `bcryptjs` în loc de `bcrypt`: fără compilare nativă la instalare. Regulile de securitate respectate: aceeași durată și același mesaj pentru utilizator necunoscut și parolă greșită (hash fals), `200` la autentificare, `JWT_SECRET` de cel puțin 32 de octeți (serverul nu pornește altfel), utilizatorul citit din bază la fiecare cerere. Conturile de laborator au parola `estudent2026`.
- Capitolul 9: baza de lucru existentă primește tabela cu `docker exec estudent-app-db psql ... -f /docker-entrypoint-initdb.d/04_utilizatori.sql` (folderul `sql/` este montat). Nu cu `Get-Content | docker exec -i`: Windows PowerShell 5.1 strică diacriticele la trimiterea textului spre un program extern.
- README, de la `etapa-09`: pasul `copy api\.env.example api\.env` lipsea din „Pornirea” (necesar din capitolul 2; lecția 2 îl explică, dar README nu). Tag-urile publicate nu se mută: corectura apare de la `etapa-09`.
- Capitolul 12: exportul catalogului cu `StreamableFile` (CSV cu `;` și BOM, pentru Excel în română); importul studenților cu `FileInterceptor` (limită 1 MB, extensia `.csv`, textul verificat ca UTF-8 cu `TextDecoder({ fatal: true })`), fiecare linie validată cu `CreateStudentDto` (`plainToInstance` + `validate`), apoi `createMany` (toți sau niciunul). `@types/multer` și `"multer"` în `types` din `api/tsconfig.json`. `LoggingInterceptor` este înregistrat în `main.ts`, nu în `configureApp`, ca să nu umple ieșirea testelor; cererile refuzate de gărzi (401/403) nu apar în jurnal, iar lecția trimite la middleware (capitolul 14). **Neverificat:** deschiderea fișierului exportat în Excel (s-au verificat doar octeții: BOM, `;`, `\r\n`). Exercițiul 2 promite pentru capitolul 13 ruta publică `GET /api/stare/baza` (`{ "baza_de_date": "ok" }` sau `503` cu „Baza de date nu răspunde”).
- Capitolul 13: `@nestjs/config` cu o funcție `validate` scrisă cu `class-validator` (aceiași decoratori ca DTO-urile), nu cu o schemă Zod/Joi: studenții cunosc deja decoratorii. Configurarea este `readonly` + `Object.freeze`; `ConfigService<AppConfig, true>`. `api/.env` rămâne pentru dezvoltare; în Docker, variabilele vin din `docker-compose.yml`. `GET /api/stare/baza` (`SELECT 1`, `503`) este verificarea stării folosită de Docker; `@nestjs/terminus` doar menționat. Imaginea serverului: multi-stage, `npm ci --omit=dev --omit=optional` (fără `--omit=optional`, `@prisma/client` aduce Prisma CLI, Studio și TypeScript ca dependențe peer opționale: 876 MB în loc de 476 MB). Interfața: nginx 1.30 (`try_files`, proxy `/api`, `client_max_body_size 2m` pentru importul CSV), port `127.0.0.1:8088` (`WEB_PORT`). Variabila Vite `VITE_MEDIU` (doar în `.env.development`) arată eticheta „dezvoltare”. Verificat real: pornirea completă (7,5 minute la prima construire), `unhealthy` la 87 s după oprirea bazei și revenirea. Exercițiul 2 promite pentru capitolul 14: `@nestjs/throttler` pe `POST /api/autentificare`, 5 cereri pe minut, `429` cu mesajul „Prea multe încercări de autentificare. Încercați din nou peste un minut.”.
- Lecția 12 (`etapa-12`) avea legătura spre lecția 6 greșită (`06-stergere-erori.md`); corectată de la `etapa-13`, iar testul `99_lectii` verifică de acum legăturile dintre lecții.
- Capitolul 14: antetele de securitate într-un middleware scris de mână (`SecurityHeadersMiddleware`, `forRoutes('*path')`), nu cu `helmet` (doar menționat). Limitarea autentificării cu `@nestjs/throttler` 6.8: 5 cereri pe minut pe ruta `POST /api/autentificare`, cu cheia **adresă + nume de utilizator** (garda `SignInThrottlerGuard`, `getTracker`), ca un laborator în spatele aceluiași NAT să nu fie blocat; se numără și autentificările reușite (comportamentul pachetului). `trust proxy` = `loopback, uniquelocal`, ca în Docker adresa să vină din `X-Forwarded-For` pus de nginx. **(cheia și limita: confirmate pe 11.12.2026)** Testele E2E: proiect separat `e2e/` (`@playwright/test` 1.66, `@axe-core/playwright` 4.14), pe toată aplicația din Docker (`docker-compose.e2e.yml`, proiectul `estudent-app-e2e`, portul 8089, baza în `tmpfs`, `down -v` la sfârșit); autentificarea o singură dată pe rol (proiectul `setup` + `storageState`), pentru că prima variantă depășea limita de 5 pe minut (captura `14-raport-e2e-esec.png` este din rularea reală). Accesibilitatea: axe (WCAG 2.1 A/AA) pe 7 pagini, 0 probleme; corectura din formularul studentului (steluța `aria-hidden`, `required`). **Neverificat:** descărcarea Chromium cu `npx playwright install chromium`; la autor testele au rulat cu Chrome instalat (`E2E_BROWSER=chrome`).
