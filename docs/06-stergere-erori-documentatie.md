# 6. Ștergerea, erorile și documentația API-ului

## Obiectivul etapei

Fișa studentului primește butonul **„Șterge studentul”**. Ștergerea pune o problemă nouă: baza de date poate **refuza** operația (studentul este înscris într-o grupă), iar utilizatorul trebuie să primească un mesaj clar, nu „Internal server error”. Pe server învățăm **filtrele de excepții**, care traduc erorile bazei de date în răspunsuri `409` / `404`, și **documentația OpenAPI** generată automat (Swagger, la `/api/docs`). În interfață înlocuim efectele scrise de mână cu **TanStack Query**: `useQuery` pentru citire, `useMutation` pentru modificări și **invalidarea cache-ului** după o modificare.

## Ce trebuie să știi dinainte

- [Capitolul 3](03-lista-studentilor.md): pipe-urile, excepțiile HTTP, `useSearchParams`, funcția de curățare a efectului.
- [Capitolul 4](04-fisa-studentului.md): `NotFoundException`, `useParams`, compunerea componentelor.
- [Capitolul 5](05-formulare.md): `POST`, `PATCH`, DTO-uri, `ValidationPipe`, `sendJson`, formularul controlat, `useNavigate`.
- Din etapa 0: cheile străine (`fk_stud_grupe_stud`) și constrângerile `UNIQUE` (`uk_studenti_matricol`) din `baza-si-teste/sql/01_schema.sql`.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - adaugi ruta `DELETE /api/studenti/:id` (răspuns `204 No Content`);
> - scrii un filtru de excepții care transformă erorile Prisma în `409 Conflict` / `404 Not Found`, cu mesaje în română;
> - generezi documentația API-ului cu `@nestjs/swagger`, la `/api/docs`;
> - în interfață, folosești `useQuery` și `useMutation`, iar erorile serverului ajung la utilizator prin clasa `ApiError`.

## 6.1 Ștergerea: `DELETE` și `204 No Content`

### Teorie

`DELETE /api/studenti/8` cere ștergerea studentului 8. După o ștergere reușită nu mai există nimic de trimis înapoi, așa că răspunsul obișnuit este **`204 No Content`**: un cod de succes, fără corp. NestJS răspunde implicit cu `200` (`201` la `POST`); alt cod se cere cu decoratorul **`@HttpCode(...)`**.

Un student nu se poate șterge oricând. Tabela `studenti_grupe` are cheia străină `fk_stud_grupe_stud` spre `studenti`, fără `ON DELETE CASCADE`: cât timp există o înscriere a studentului, PostgreSQL refuză ștergerea. Este exact comportamentul dorit: nu pierdem din greșeală situația școlară a cuiva.

### În proiect

`api/src/students/students.controller.ts`:

```ts
// DELETE /api/studenti/7: raspunsul 204 No Content (fara corp) inseamna "sters"
@Delete(':id')
@HttpCode(204)
async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
  await this.students.remove(id);
}
```

`api/src/students/students.service.ts`:

```ts
// Sterge studentul; 404 daca nu exista. Daca studentul este inscris intr-o grupa, baza de date
// refuza (cheia straina fk_stud_grupe_stud), iar PrismaExceptionFilter raspunde cu 409.
async remove(id: number): Promise<void> {
  await this.ensureExists(id);
  await this.prisma.studenti.delete({ where: { pk_student: id } });
}
```

### Rezultat

```text
LOG [RouterExplorer] Mapped {/api/studenti/:id, DELETE} route +0ms
```

Un student nou, fără înscrieri, se șterge: `204`, iar un `GET` după aceea dă `404`. Pentru un student înscris, răspunsul este în secțiunea următoare.

## 6.2 Filtrele de excepții: erorile bazei de date devin răspunsuri clare

### Teorie

Când PostgreSQL refuză o operație (o cheie străină, o valoare `UNIQUE` repetată), Prisma aruncă o excepție de tipul **`PrismaClientKnownRequestError`**, cu un cod:

| Codul Prisma | Ce s-a întâmplat | Răspunsul HTTP potrivit |
|---|---|---|
| `P2002` | valoare repetată într-o coloană `UNIQUE` | `409 Conflict` |
| `P2003` | cheie străină: linia este folosită în altă tabelă | `409 Conflict` |
| `P2025` | linia căutată nu există | `404 Not Found` |

NestJS nu cunoaște aceste excepții și răspunde cu `500 Internal Server Error`, ca în capitolul 5. Ar fi greșit: nu este o defecțiune a serverului, ci o cerere care nu poate fi îndeplinită.

Un **filtru de excepții** (*exception filter*) este o clasă care **prinde** un anumit tip de excepție, aruncată oriunde în aplicație, și construiește răspunsul HTTP. Decoratorul `@Catch(TipulExceptiei)` spune ce prinde filtrul, iar metoda `catch(exception, host)` scrie răspunsul.

```text
controler ─► serviciu ─► Prisma ─► PostgreSQL: „violates foreign key constraint fk_stud_grupe_stud”
                                      │
                       PrismaClientKnownRequestError (P2003)
                                      │
               PrismaExceptionFilter ─┴─► 409 { message: "Studentul este înscris ..." }
```

Avantajul: serviciile rămân simple (nu verifică de mână fiecare constrângere înainte de operație), iar regulile rămân în baza de date, unde sunt sigure.

### În proiect

`api/src/common/prisma-exception.filter.ts`:

```ts
// Mesajele pentru constrangerile din baza-si-teste/sql/01_schema.sql, dupa numele lor.
// O constrangere care nu este aici primeste un mesaj general.
const CONSTRAINT_MESSAGES: Record<string, string> = {
  uk_studenti_matricol: 'Există deja un student cu acest număr matricol',
  uk_studenti_email: 'Există deja un student cu această adresă de email',
  fk_stud_grupe_stud: 'Studentul este înscris într-o grupă și nu poate fi șters',
};

// Filtru de exceptii: prinde erorile cunoscute ale Prisma (constrangeri incalcate in baza
// de date) si le transforma in raspunsuri HTTP clare, in locul lui 500 Internal Server Error.
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, message } = translate(error);
    // aceeasi forma ca raspunsurile de eroare ale NestJS: { message, error, statusCode }
    response.status(status).json({ message, error: errorName(status), statusCode: status });
  }
}

// Codul erorii Prisma -> codul HTTP si mesajul
function translate(error: Prisma.PrismaClientKnownRequestError): { status: number; message: string } {
  const constraint = constraintName(error);
  const known = constraint ? CONSTRAINT_MESSAGES[constraint] : undefined;
  switch (error.code) {
    case 'P2002': // UNIQUE: valoarea exista deja
      return { status: HttpStatus.CONFLICT, message: known ?? 'Valoarea există deja' };
    case 'P2003': // FOREIGN KEY: linia este folosita in alta tabela (sau trimite spre o linie inexistenta)
      return { status: HttpStatus.CONFLICT, message: known ?? 'Datele sunt legate de alte înregistrări' };
    case 'P2025': // linia cautata nu exista
      return { status: HttpStatus.NOT_FOUND, message: 'Înregistrarea nu există' };
    default:
      return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Eroare la baza de date' };
  }
}

// Numele constrangerii incalcate. Prisma 7, cu adaptorul pg, il pune in
// meta.driverAdapterError.cause.constraint.index; ?. evita eroarea daca lipseste ceva.
function constraintName(error: Prisma.PrismaClientKnownRequestError): string | undefined {
  const adapterError = error.meta?.driverAdapterError as { cause?: { constraint?: { index?: string } } } | undefined;
  return adapterError?.cause?.constraint?.index;
}
```

Mesajele sunt alese după **numele constrângerii**. Aici se vede de ce numele constrângerilor din `baza-si-teste/sql/01_schema.sql` sunt alese cu grijă (`uk_studenti_matricol`, nu un nume generat automat): același nume apare în eroarea PostgreSQL, în eroarea Prisma și în tabelul de mesaje. Când capitolele următoare adaugă reguli noi (catalogul, înscrierile), adaugă doar o linie în `CONSTRAINT_MESSAGES`.

Filtrul se activează pentru toată aplicația în `api/src/configure-app.ts`:

```ts
// erorile bazei de date devin raspunsuri 409 / 404 cu mesaje clare (capitolul 6)
app.useGlobalFilters(new PrismaExceptionFilter());
```

> [!NOTE]
> **Observație: `implements`**
> `class PrismaExceptionFilter implements ExceptionFilter` promite că clasa are tot ce cere interfața `ExceptionFilter` din NestJS: o metodă `catch(exception, host)`. Dacă metoda lipsește sau are alți parametri, compilatorul dă o eroare. Spre deosebire de `extends` (capitolul 2), `implements` nu moștenește cod; doar verifică forma clasei.

> [!NOTE]
> **Observație: `switch`**
> `switch (error.code)` compară valoarea cu fiecare `case`, în ordine, și execută ramura potrivită; `return` iese din funcție, deci nu mai trece la ramura următoare. `default` tratează orice alt cod. Este o formă mai ușor de citit decât un șir de `if ... else if`.

### Rezultat

```text
PS> curl.exe -i -X DELETE http://localhost:3000/api/studenti/1
HTTP/1.1 409 Conflict
{"message":"Studentul este înscris într-o grupă și nu poate fi șters","error":"Conflict","statusCode":409}

PS> curl.exe -X POST http://localhost:3000/api/studenti -H "content-type: application/json" -d '{\"nume_student\":\"A\",\"prenume_student\":\"B\",\"nr_matricol\":1001}'
{"message":"Există deja un student cu acest număr matricol","error":"Conflict","statusCode":409}
```

Același număr matricol dădea `500` în capitolul 5. Studentul 1 a rămas în baza de date.

## 6.3 Documentația API-ului: OpenAPI și Swagger

### Teorie

Un API este folosit de alții: interfața noastră, o aplicație mobilă, colegii care scriu alt program. Ei trebuie să știe ce rute există, ce parametri primesc și ce răspund. **OpenAPI** este formatul standard (un fișier JSON) care descrie un API HTTP. **Swagger UI** este o pagină web care afișează această descriere și permite încercarea fiecărei rute direct din browser.

Pachetul **`@nestjs/swagger`** construiește descrierea OpenAPI din codul existent: controlerele, rutele, parametrii și DTO-urile. Documentația nu se scrie separat, deci nu poate rămâne în urma codului.

### În proiect

Din rădăcina proiectului:

```powershell
npm install @nestjs/swagger@12 -w api
npm uninstall @nestjs/mapped-types -w api
```

În `api/src/configure-app.ts`:

```ts
// documentatia API-ului, generata din controlere si DTO-uri: /api/docs (capitolul 6)
const config = new DocumentBuilder()
  .setTitle('eStudent API')
  .setDescription('Studenții și notele facultății')
  .setVersion('0.1.0')
  .build();
SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config));
```

Rutele se grupează cu `@ApiTags('studenti')` pe fiecare controler. Ca documentația să descrie și câmpurile DTO-urilor, `api/nest-cli.json` activează **pluginul** Swagger, care citește tipurile proprietăților și regulile `class-validator` la compilare:

```json
"compilerOptions": {
  "deleteOutDir": true,
  "plugins": ["@nestjs/swagger"]
}
```

`UpdateStudentDto` folosește acum `PartialType` din `@nestjs/swagger` (în locul lui `@nestjs/mapped-types`, care a fost dezinstalat): face același lucru și păstrează descrierea câmpurilor pentru documentație. Declarația `implements Partial<StudentInput>` din capitolul 5 rămâne neschimbată.

> [!NOTE]
> **Observație: de ce Swagger vede DTO-urile, dar nu tipurile din `shared/`.** Pluginul Swagger lucrează cu **clase**: o clasă există și la rulare, iar pluginul îi adaugă descrierea câmpurilor. Tipurile din `shared/` (`interface`, `type`) dispar complet la compilare, deci nu pot fi citite de nimic la rulare. De aceea cererile (DTO-urile) apar în documentație cu toate câmpurile și regulile, iar un răspuns descris doar printr-un tip din `shared/` apare fără câmpuri. Pentru `GET /api/domenii` (`Promise<Domain[]>`), `/api/docs-json` conține doar:
>
> ```json
> {"200":{"description":"","content":{"application/json":{"schema":{"type":"array","items":{"type":"object"}}}}}}
> ```
>
> Pentru acest curs ne ajunge: tipurile comune protejează deja ambele capete la compilare. Un API public ar descrie răspunsurile cu clase și `@ApiProperty`, pe server.

### Rezultat

`http://localhost:5173/api/docs` (prin proxy-ul Vite) sau `http://localhost:3000/api/docs`:

![Documentația Swagger a API-ului eStudent](img/06-swagger.png)

Deschideți `POST /api/studenti`, apăsați **Try it out**, completați JSON-ul și **Execute**: cererea pleacă spre server, iar răspunsul apare sub ea. Descrierea brută este la `/api/docs-json`; pentru DTO-ul creării, pluginul a găsit singur regulile:

```json
{"type":"object","properties":{"nume_student":{"type":"string","maxLength":50},"prenume_student":{"type":"string","maxLength":50},"nr_matricol":{"type":"number","nullable":true,"minimum":1},"data_nasterii":{"type":"string","nullable":true},"email":{"type":"string","nullable":true,"maxLength":100,"format":"email"}},"required":["nume_student","prenume_student"]}
```

## 6.4 Erorile în interfață: clasa `ApiError`

### Teorie

Până acum, `getJson` arunca un `Error` cu un text general („Serverul a răspuns 404 la ...”), iar mesajul trimis de server se pierdea. Ca interfața să poată afișa mesajul serverului și să știe codul HTTP, definim o **clasă de eroare proprie**, care moștenește `Error` și adaugă câmpurile `status` și `messages`. Orice cod care prinde excepția poate verifica, cu `instanceof`, dacă este o eroare venită de la server.

### În proiect

`web/src/api.ts`:

```ts
// O eroare primita de la server: codul HTTP si mesajele trimise de server (capitolul 6).
// Clasa extinde Error, deci se poate arunca si prinde ca orice exceptie.
export class ApiError extends Error {
  readonly status: number
  readonly messages: string[]

  constructor(status: number, messages: string[]) {
    super(messages.join('\n')) // constructorul clasei Error primeste mesajul
    this.name = 'ApiError'
    this.status = status
    this.messages = messages
  }
}
```

`getJson` și `sendJson` folosesc aceeași funcție pentru răspunsuri:

```ts
async function readResponse<T>(raspuns: Response, url: string): Promise<T> {
  if (raspuns.status === 204) return undefined as T // 204 No Content: raspuns fara corp
  const data: unknown = await raspuns.json().catch(() => null) // corpul poate sa nu fie JSON
  if (!raspuns.ok) {
    throw new ApiError(raspuns.status, errorMessages(data) ?? [`Serverul a răspuns ${raspuns.status} la ${url}`])
  }
  return data as T
}
```

`sendJson` acceptă acum și metoda `DELETE`, fără corp, iar `deleteStudent(id)` o folosește.

> [!NOTE]
> **Observație: clase de eroare proprii și `instanceof`**
> `class ApiError extends Error` creează un tip nou de excepție, care **este** și un `Error` (are `message`, apare corect în consolă), dar are în plus `status` și `messages`. `err instanceof ApiError` verifică, în timpul rulării, dacă obiectul a fost creat cu această clasă; după verificare, TypeScript știe că `err.messages` există. În `web/`, câmpurile se declară separat și se completează în constructor (setarea `erasableSyntaxOnly` a proiectului Vite nu permite forma scurtă `constructor(public status: number)` din `api/`).

### Rezultat

Fișa unui student inexistent afișează acum mesajul serverului: „Nu pot încărca fișa: Studentul 999 nu exista”.

## 6.5 TanStack Query: `useQuery`

### Teorie

Fiecare pagină de până acum repeta același cod: o stare pentru date, una pentru eroare, un efect care pornește cererea, steagul `ignore` pentru răspunsurile întârziate. Și ceva lipsea: dacă ne întoarcem pe o pagină deja văzută, datele se cer din nou de la zero.

**TanStack Query** (fostul React Query) este o bibliotecă pentru **datele venite de la server**. Hook-ul **`useQuery`** primește:

- o **cheie** (`queryKey`), o listă care identifică datele, de exemplu `['student', '8']`;
- o **funcție** (`queryFn`) care le cere de la server.

și întoarce `data`, `error`, `isPending` și altele. Biblioteca păstrează răspunsurile într-un **cache** (o memorie), după cheie:

- când cheia se schimbă (altă pagină a listei), cererea pornește singură;
- dacă datele cu aceeași cheie sunt deja în cache, sunt afișate imediat, apoi reîmprospătate în fundal;
- răspunsurile întârziate sunt tratate corect, fără `ignore`;
- o cerere eșuată poate fi încercată din nou automat.

Cache-ul este creat o singură dată, în `main.tsx`, și dat tuturor componentelor de `QueryClientProvider`.

### În proiect

```powershell
npm install @tanstack/react-query@5 -w web
```

`web/src/query-client.ts` creează clientul (cache-ul) cu o regulă: erorile `4xx` nu se reîncearcă (un `404` ar veni la fel și a doua oară):

```ts
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failures, error) => !(error instanceof ApiError && error.status < 500) && failures < 1,
      },
    },
  })
}
```

`web/src/main.tsx` îl dă aplicației:

```tsx
const queryClient = createQueryClient()

// ... cererea GET /api/stare din capitolul 1, neschimbata ...

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App status={status} />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
```

Lista studenților (`web/src/pages/StudentsPage.tsx`): starea `data`/`error` și tot efectul din capitolul 3 se înlocuiesc cu un apel:

```tsx
// useQuery cere pagina de la server si o pastreaza in cache, sub cheia ['studenti', search, page].
// Cand cheia se schimba (alta cautare sau alta pagina), cererea porneste singura.
const { data, error } = useQuery({
  queryKey: ['studenti', search, page],
  queryFn: () => {
    const query = new URLSearchParams({ cautare: search, pagina: String(page), pe_pagina: String(PER_PAGE) })
    return getJson<Page<StudentRow>>(`/api/studenti?${query}`)
  },
  placeholderData: keepPreviousData, // pagina veche ramane afisata cat se incarca cea noua
})
```

La fel, fișa (`StudentPage.tsx`):

```tsx
const { data: student, error } = useQuery({
  queryKey: ['student', id],
  queryFn: () => getJson<StudentDetail>(`/api/studenti/${id}`),
})
```

Pagina formularului cere studentul cu **aceeași cheie** (`['student', id]`) și opțiunea `enabled: editing` (la „Student nou” nu se cere nimic). Venind de pe fișă, datele sunt deja în cache, iar formularul apare imediat.

### Rezultat

Treceți de la pagina 1 la pagina 2 a listei și înapoi: a doua oară, pagina 1 apare imediat, din cache. În fila **Network** (F12) se vede cererea de reîmprospătare din fundal.

## 6.6 TanStack Query: `useMutation` și invalidarea cache-ului

### Teorie

Cererile care **modifică** date (`POST`, `PATCH`, `DELETE`) nu se fac cu `useQuery`, ci cu **`useMutation`**. Hook-ul primește funcția care trimite cererea (`mutationFn`) și, opțional, ce se întâmplă după succes (`onSuccess`); întoarce funcția `mutate(...)`, care pornește operația, și starea ei: `isPending`, `error`.

După o modificare, datele din cache nu mai sunt actuale: lista încă îl conține pe studentul șters. **Invalidarea** (`queryClient.invalidateQueries({ queryKey: ['studenti'] })`) marchează ca expirate toate datele a căror cheie **începe** cu `['studenti']` (toate paginile, toate căutările): data viitoare când sunt afișate, se cer din nou de la server.

### În proiect

Ștergerea, pe fișa studentului (`web/src/pages/StudentPage.tsx`):

```tsx
// modificarea datelor pe server: useMutation
const removal = useMutation({
  mutationFn: () => deleteStudent(Number(id)),
  onSuccess: () => {
    // datele din cache despre studenti nu mai sunt actuale: listele se vor cere din nou
    queryClient.invalidateQueries({ queryKey: ['studenti'] })
    queryClient.removeQueries({ queryKey: ['student', id] })
    navigate('/studenti')
  },
})

function onDelete() {
  if (!student) return
  // fereastra de confirmare a browserului: true = OK, false = Cancel
  if (window.confirm(`Ștergeți studentul ${student.nume_student} ${student.prenume_student}?`)) {
    removal.mutate()
  }
}
```

Butonul este dezactivat cât timp ștergerea este în curs (`disabled={removal.isPending}`), iar o eroare (de exemplu, `409`) apare deasupra datelor: `{removal.error && <p className="eroare" role="alert">{removal.error.message}</p>}`.

Formularul folosește tot `useMutation` (`web/src/pages/StudentFormPage.tsx`):

```tsx
const save = useMutation({
  mutationFn: (data: StudentInput) => (editing ? updateStudent(Number(id), data) : createStudent(data)),
  onSuccess: (saved) => {
    // lista si fisa acestui student trebuie citite din nou de la server
    queryClient.invalidateQueries({ queryKey: ['studenti'] })
    queryClient.invalidateQueries({ queryKey: ['student', String(saved.pk_student)] })
    navigate(`/studenti/${saved.pk_student}`)
  },
})

// mesajele de eroare ale salvarii: lista trimisa de server sau mesajul exceptiei
const errors = save.error ? (save.error instanceof ApiError ? save.error.messages : [save.error.message]) : []
```

Formularul propriu-zis s-a mutat în componenta `web/src/components/StudentForm.tsx`, iar conversiile valorilor, în `web/src/student-form-values.ts`. Componenta nu știe nimic despre server: primește valorile inițiale, mesajele de eroare și o funcție `onSave`. Pagina o afișează doar după ce știe valorile inițiale, așa că `useState(initialValues)` primește direct datele studentului, fără efectul din capitolul 5.

### Rezultat

Fișa are acum două butoane:

![Fișa studentului, cu butoanele „Modifică datele” și „Șterge studentul”](img/06-fisa-butoane.png)

„Șterge studentul” pentru Ioana Andrieș, confirmat cu OK: serverul refuză, iar mesajul lui apare pe fișă.

![Ștergerea refuzată de server (409)](img/06-stergere-refuzata.png)

Un student adăugat în capitolul 5, fără înscrieri, se șterge, iar aplicația revine la listă, fără el.

## Rulează și verifică

Din folderul proiectului:

```powershell
docker compose up -d db
npm install
npm run start:dev -w api
```

În altă fereastră, tot din folderul proiectului:

```powershell
npm run dev -w web
```

`npm install` aduce pachetele noi (`@nestjs/swagger` pentru server, `@tanstack/react-query` pentru interfață). Verificați:

- `http://localhost:5173/studenti/1`: fișa are butoanele „Modifică datele” și „Șterge studentul”; ștergerea Ioanei Andrieș, confirmată cu OK, este refuzată, iar mesajul serverului apare pe fișă (capturile din 6.6).
- Adăugați un student nou (capitolul 5) și ștergeți-l: aplicația revine la listă, fără el.
- În formularul „+ Student nou”, numărul matricol 1001 (existent) primește mesajul „Există deja un student cu acest număr matricol” (răspunsul `409` din 6.2).
- `http://localhost:5173/studenti/999`: fișa afișează mesajul serverului (rezultatul din 6.4).
- `http://localhost:5173/api/docs`: documentația Swagger (captura din 6.3); încercați `DELETE /api/studenti/{id}` cu **Try it out** pentru studentul 1 și comparați cu răspunsul `409` din 6.2.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| tot `500 Internal server error` la un duplicat | filtrul nu este înregistrat (`useGlobalFilters`) sau `@Catch` prinde altă clasă |
| mesajul general „Valoarea există deja” în loc de cel exact | numele constrângerii nu este în `CONSTRAINT_MESSAGES` |
| `DELETE` răspunde `200` cu corp gol | lipsește `@HttpCode(204)` |
| `/api/docs` nu arată câmpurile DTO-ului | lipsește pluginul `@nestjs/swagger` din `nest-cli.json` (serverul trebuie repornit) |
| `No QueryClient set, use QueryClientProvider to set one` | aplicația nu este înfășurată în `QueryClientProvider` |
| după ștergere, studentul apare încă în listă | lipsește `invalidateQueries({ queryKey: ['studenti'] })` |

## Lucrează singur

Pornind de la `etapa-06`:

1. Mutați și `FacultyStructure` (capitolul 2) pe `useQuery`: trei interogări, cu cheile `['domenii']`, `['specializari']`, `['grupe']`.
2. Pregătiți capitolul 7: adăugați rutele `GET /api/discipline?grupa=1` (disciplinele specializării și anului de studiu ale grupei cu cheia 1) și `GET /api/catalog?grupa=1&disciplina=1&an=1` (studenții înscriși în grupă în anul universitar dat, cu nota fiecăruia la disciplină, dacă există). Verificați pornind aplicația (`http://localhost:5173/api/discipline?grupa=5` dă disciplinele grupei 6403, printre care SAD1, iar `http://localhost:5173/api/catalog?grupa=5&disciplina=7&an=3`, studenții grupei în 2026-2027, ca în rezultatul din capitolul 7, secțiunea 7.1) și comparați cu soluția: `git diff etapa-06 etapa-07 -- api/src web/src shared`.

## Întrebări de verificare

1. De ce o ștergere reușită răspunde cu `204` și nu cu `200`?
2. Ce face un filtru de excepții? De ce este mai bine decât să verificăm în serviciu, înainte de ștergere, dacă studentul are înscrieri?
3. De unde știe `PrismaExceptionFilter` ce mesaj să trimită pentru o constrângere anume?
4. Ce avantaje are documentația generată de `@nestjs/swagger` față de una scrisă de mână?
5. Ce este cheia unei interogări în TanStack Query și de ce `['studenti', search, page]` conține căutarea și pagina?
6. Ce face `invalidateQueries` și de ce este nevoie de ea după o ștergere?

<details>
<summary>Răspunsuri</summary>

1. `204 No Content` spune exact că operația a reușit și că nu există un corp de răspuns; după ștergere nu mai avem ce trimite.
2. Prinde un tip de excepție aruncat oriunde în aplicație și construiește răspunsul HTTP. Verificarea în serviciu ar dubla regula din baza de date (cheia străină) și ar lăsa o fereastră de timp în care altcineva adaugă o înscriere între verificare și ștergere. Baza de date verifică sigur, în aceeași operație; filtrul doar traduce refuzul.
3. Din numele constrângerii încălcate, pe care Prisma îl primește de la PostgreSQL (`fk_stud_grupe_stud`), căutat în tabelul `CONSTRAINT_MESSAGES`.
4. Se construiește din cod (controlere, rute, DTO-uri), deci este mereu la zi; permite încercarea rutelor din browser; formatul OpenAPI poate fi citit și de alte programe (de exemplu, generatoare de cod).
5. Este identificatorul datelor în cache. Fiecare combinație de căutare și pagină este un set diferit de date; când una dintre ele se schimbă, cheia se schimbă, iar TanStack Query cere datele noi (sau le ia din cache, dacă le are).
6. Marchează ca expirate datele din cache cu o anumită cheie (toate cele care încep cu `['studenti']`), ca să fie cerute din nou de la server. Fără ea, lista din cache l-ar mai conține pe studentul șters.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-05 etapa-06 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 21 files changed, 510 insertions(+), 182 deletions(-)
```

Pe scurt:

- `api/`: ruta `DELETE` (`remove` în serviciu), `src/common/prisma-exception.filter.ts`, Swagger (`@nestjs/swagger`, `configure-app.ts`, pluginul din `nest-cli.json`, `@ApiTags` pe controlere), `PartialType` din `@nestjs/swagger` (fără `@nestjs/mapped-types`);
- `web/`: dependența `@tanstack/react-query`; `query-client.ts`, `QueryClientProvider` în `main.tsx`; `ApiError`, `readResponse`, `deleteStudent` în `api.ts`; paginile listei, fișei și formularului cu `useQuery`/`useMutation`; componenta `StudentForm` și `student-form-values.ts`; butonul „Șterge studentul”;
