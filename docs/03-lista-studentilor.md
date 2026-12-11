# 3. Lista studenților: căutare și paginare

## Obiectivul etapei

Adăugăm pagina **Studenți**: un tabel cu toți studenții facultății, cu o casetă de căutare după nume și butoane de paginare. Pe server învățăm cum primește o rută **parametri de interogare** (`?cautare=pop&pagina=2`) și cum îi verifică **pipe-urile**; în interfață învățăm **React Router**: mai multe pagini în aceeași aplicație, un meniu comun și parametrii păstrați în adresă.

## Ce trebuie să știi dinainte

- [Capitolul 1](01-primul-server-si-prima-pagina.md): controlere și rute; componente și props.
- [Capitolul 2](02-structura-facultatii.md): Prisma (`findMany`, `orderBy`), servicii și injectarea dependențelor; `useState`, `useEffect`, `getJson`, liste cu `key`, `fetch` simulat în teste.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - adaugi ruta `GET /api/studenti`, cu parametrii `cautare`, `pagina` și `pe_pagina`;
> - verifici parametrii cu pipe-uri și răspunzi cu `400 Bad Request` la valori greșite;
> - faci căutarea și paginarea în baza de date, cu Prisma (`where`, `skip`, `take`, `count`);
> - împarți interfața în pagini cu React Router: un cadru comun (antet + meniu) și paginile „Acasă” și „Studenți”;
> - păstrezi textul căutat și pagina curentă în adresă, cu `useSearchParams`.

## 3.1 Parametrii de interogare: `@Query`

### Teorie

O adresă HTTP are două părți care ne interesează acum:

```text
http://localhost:3000/api/studenti?cautare=bur&pagina=1&pe_pagina=10
                     └── calea ──┘ └────── șirul de interogare ──────┘
```

- **calea** (*path*) spune *ce* resursă cerem: lista studenților;
- **șirul de interogare** (*query string*), după `?`, spune *cum* o vrem: filtrată, a câta pagină, câte linii. Este format din perechi `nume=valoare`, despărțite prin `&`.

Parametrii de interogare sunt opționali: `GET /api/studenti` fără niciun parametru trebuie să funcționeze și el, cu valori implicite. Toate valorile sosesc ca **text**: în `pagina=2`, serverul primește șirul `"2"`, nu numărul 2.

În NestJS, un parametru de interogare ajunge în metoda controlerului prin decoratorul **`@Query('nume')`** pus pe un parametru al metodei.

### În proiect

Modulul nou `api/src/students/` are aceeași formă ca modulul structurii facultății din capitolul 2: `students.module.ts`, `students.controller.ts`, `students.service.ts`. `AppModule` îl adaugă în `imports`. Controlerul (`api/src/students/students.controller.ts`):

```ts
// cel mult atatea linii pe pagina, ca un client sa nu poata cere toata baza deodata
const MAX_PER_PAGE = 50;

@Controller('studenti')
export class StudentsController {
  constructor(private readonly students: StudentsService) {}

  // GET /api/studenti?cautare=bur&pagina=1&pe_pagina=10
  // Pipe-urile transforma si verifica parametrii inainte sa ajunga in metoda:
  //   DefaultValuePipe - valoarea implicita, daca parametrul lipseste;
  //   ParseIntPipe     - textul din adresa devine numar; "abc" da 400 Bad Request.
  @Get()
  findAll(
    @Query('cautare', new DefaultValuePipe('')) search: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pe_pagina', new DefaultValuePipe(10), ParseIntPipe) perPage: number,
  ) {
    if (page < 1 || perPage < 1 || perPage > MAX_PER_PAGE) {
      throw new BadRequestException(`pagina >= 1 si pe_pagina intre 1 si ${MAX_PER_PAGE}`);
    }
    return this.students.findAll(search.trim(), page, perPage);
  }
}
```

`@Controller('studenti')` dă prefixul tuturor rutelor din clasă, iar `@Get()` fără argument înseamnă chiar adresa `/api/studenti`. Numele parametrilor din adresă sunt în română (`cautare`, `pagina`), ca rutele; variabilele din cod sunt în engleză (`search`, `page`).

### Rezultat

```text
LOG [RouterExplorer] Mapped {/api/studenti, GET} route +1ms
```

```text
PS> curl.exe "http://localhost:3000/api/studenti?cautare=bur"
{"elemente":[{"pk_student":3,"nume_student":"Burlacu","prenume_student":"Cosmin","nr_matricol":1003,"email":"cosmin.burlacu@student.exemplu.ro"},{"pk_student":4,"nume_student":"Burlacu","prenume_student":"Lucian","nr_matricol":1004,"email":null}],"total":2,"pagina":1,"pe_pagina":10}
```

> [!TIP]
> În PowerShell, puneți adresa între ghilimele când conține `&`: altfel, PowerShell taie comanda la `&`.

## 3.2 Pipe-urile: transformarea și verificarea parametrilor

### Teorie

Un **pipe** („țeavă”) este o clasă prin care trece o valoare înainte să ajungă în metoda controlerului. Un pipe poate face două lucruri:

- **transformarea**: textul `"2"` devine numărul `2`;
- **validarea**: dacă valoarea nu este bună, pipe-ul aruncă o excepție, iar metoda controlerului **nu mai este apelată**. Clientul primește un răspuns `400 Bad Request`.

```text
?pagina=2    ──► DefaultValuePipe(1) ──► ParseIntPipe ──► page = 2
(lipsește)   ──► DefaultValuePipe(1) ──► ParseIntPipe ──► page = 1
?pagina=abc  ──► DefaultValuePipe(1) ──► ParseIntPipe ──✗ 400 Bad Request
```

Pipe-urile se aplică în ordinea în care sunt scrise. NestJS are pipe-uri gata făcute: `ParseIntPipe`, `ParseBoolPipe`, `ParseUUIDPipe`, `DefaultValuePipe`, `ValidationPipe` (capitolul 5) și altele.

Verificările care nu sunt doar „este un număr?” (de exemplu, „pagina cel puțin 1”) le facem în controler. O **excepție HTTP** aruncată în controler, ca `BadRequestException`, este transformată de NestJS într-un răspuns cu codul potrivit și un mesaj JSON.

### În proiect

În controlerul de mai sus:

- `new DefaultValuePipe('')`: căutarea lipsă devine textul gol;
- `new DefaultValuePipe(1), ParseIntPipe`: pagina lipsă devine 1, iar pagina dată ca text devine număr;
- `throw new BadRequestException(...)`: limitele paginii și ale mărimii paginii. Limita de 50 de linii protejează serverul: fără ea, un client ar putea cere `pe_pagina=1000000`.

> [!NOTE]
> **Observație: `new` și clasele ca valori**
> `ParseIntPipe` este scris fără `new`, iar `DefaultValuePipe` cu `new`. NestJS acceptă ambele forme: o **clasă** (pe care o instanțiază singur, prin injectarea dependențelor) sau un **obiect** gata creat. `DefaultValuePipe` are nevoie de un argument (valoarea implicită), deci îl creăm noi, cu `new DefaultValuePipe(1)`.

### Rezultat

```text
PS> curl.exe -i "http://localhost:3000/api/studenti?pagina=abc"
HTTP/1.1 400 Bad Request
{"message":"Validation failed (numeric string is expected)","error":"Bad Request","statusCode":400}

PS> curl.exe "http://localhost:3000/api/studenti?pe_pagina=1000"
{"message":"pagina >= 1 si pe_pagina intre 1 si 50","error":"Bad Request","statusCode":400}
```

Primul mesaj vine din `ParseIntPipe`, al doilea din controlerul nostru.

## 3.3 Căutarea și paginarea în baza de date

### Teorie

Lista poate fi lungă: o facultate are mii de studenți. Nu trimitem toată tabela în browser, ci doar **pagina** cerută. Paginarea are nevoie de două interogări:

1. liniile paginii: sărim peste primele `(pagina - 1) × pe_pagina` linii și luăm următoarele `pe_pagina`;
2. numărul total de linii care respectă filtrul, ca interfața să știe câte pagini există.

În SQL, cu căutarea „bur” și pagina 2 de câte 10 linii:

```sql
SELECT pk_student, nume_student, prenume_student, nr_matricol, email
FROM studenti
WHERE nume_student ILIKE '%bur%' OR prenume_student ILIKE '%bur%'
ORDER BY nume_student, prenume_student
OFFSET 10 LIMIT 10;

SELECT count(*) FROM studenti
WHERE nume_student ILIKE '%bur%' OR prenume_student ILIKE '%bur%';
```

`ILIKE` este `LIKE` fără deosebire între literele mari și mici. Paginarea are sens doar cu o ordine fixă (`ORDER BY`): fără ea, baza poate întoarce liniile în altă ordine la fiecare cerere.

### În proiect

Prisma scrie aceleași interogări din opțiunile lui `findMany` și `count` (`api/src/students/students.service.ts`):

```ts
// O pagina din lista studentilor: elementele si informatiile pentru paginare.
export interface Page<T> {
  elemente: T[];
  total: number; // cate linii respecta filtrul, in total
  pagina: number;
  pe_pagina: number;
}

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  // Lista studentilor, ordonata dupa nume, cu cautare si paginare.
  // search: o parte din nume sau prenume (fara diferenta intre litere mari si mici)
  async findAll(search: string, page: number, perPage: number): Promise<Page<StudentRow>> {
    const where = search
      ? {
          OR: [
            { nume_student: { contains: search, mode: 'insensitive' as const } },
            { prenume_student: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    // doua interogari: numarul total si liniile paginii cerute
    const [total, elemente] = await Promise.all([
      this.prisma.studenti.count({ where }),
      this.prisma.studenti.findMany({
        where,
        orderBy: [{ nume_student: 'asc' }, { prenume_student: 'asc' }],
        skip: (page - 1) * perPage, // cate linii sarim
        take: perPage, // cate linii luam
        select: { pk_student: true, nume_student: true, prenume_student: true, nr_matricol: true, email: true },
      }),
    ]);
    return { elemente, total, pagina: page, pe_pagina: perPage };
  }
}
```

| Prisma | SQL |
|---|---|
| `where: { OR: [ ... ] }` | `WHERE ... OR ...` |
| `contains: search, mode: 'insensitive'` | `ILIKE '%text%'` |
| `orderBy: [{ nume_student: 'asc' }, { prenume_student: 'asc' }]` | `ORDER BY nume_student, prenume_student` |
| `skip`, `take` | `OFFSET`, `LIMIT` |
| `select: { ... }` | lista coloanelor din `SELECT` |
| `count({ where })` | `SELECT count(*) ... WHERE ...` |

Fără căutare, `where` este obiectul gol `{}`: nicio condiție. `select` alege doar coloanele afișate în tabel; data nașterii nu pleacă spre browser.

> [!NOTE]
> **Observație: interfețe generice**
> `Page<T>` este o **interfață generică**: descrie o pagină din *orice* listă. `T` este tipul elementelor: `Page<StudentRow>` are `elemente: StudentRow[]`. Aceeași interfață va servi și altor liste (capitolul 7), fără să o rescriem. Tipurile generice le-am folosit deja (`Promise<T>`, `getJson<T>`); acum am scris unul.

> [!NOTE]
> **Observație: `as const`**
> Prisma acceptă pentru `mode` doar textele `'default'` și `'insensitive'`. Fără `as const`, TypeScript ar deduce pentru `mode` tipul general `string` și ar refuza codul. `'insensitive' as const` spune: „tipul este exact textul `'insensitive'`”. Revenim la tipurile literale în capitolul 10.

### Rezultat

```text
PS> curl.exe "http://localhost:3000/api/studenti?cautare=andries"
{"elemente":[],"total":0,"pagina":1,"pe_pagina":10}
```

> [!WARNING]
> **Diacriticele contează.** Căutarea „andries” nu o găsește pe „Andrieș”: pentru baza de date, `s` și `ș` sunt litere diferite. Căutarea „andrie” o găsește. O căutare care ignoră diacriticele cere extensia PostgreSQL `unaccent`; nu o folosim în curs.

## 3.4 React Router: mai multe pagini în aceeași aplicație

### Teorie

Aplicația noastră este o **SPA** (*Single-Page Application*): browserul încarcă o singură dată `index.html` și codul JavaScript, apoi React schimbă conținutul paginii fără să mai ceară alt HTML de la server. Totuși, vrem adrese diferite pentru secțiuni diferite (`/`, `/studenti`): să le putem salva ca semne de carte, să le trimitem altcuiva, să funcționeze butonul **Înapoi** al browserului.

Un **router** leagă adresa din bara browserului de componenta afișată. Biblioteca folosită este **React Router** (versiunea 8). Elementele ei:

| Element | Rolul |
|---|---|
| `<BrowserRouter>` | urmărește adresa din bara browserului |
| `<Routes>`, `<Route path="..." element={...} />` | tabelul rutelor: pentru fiecare adresă, componenta afișată |
| `<Route index>` | ruta adresei părintelui (aici, `/`) |
| `<Route path="*">` | orice altă adresă: pagina „nu există” |
| `<Outlet />` | locul în care o rută părinte afișează ruta copil |

Rutele pot fi **imbricate**: o rută părinte fără `path` afișează cadrul comun al paginilor (antetul, meniul), iar în `<Outlet />` apare pagina curentă.

```text
/            Layout ── Outlet = HomePage
/studenti    Layout ── Outlet = StudentsPage
/altceva     Layout ── Outlet = NotFoundPage
```

### În proiect

O dependență nouă, în `web/`:

```powershell
npm install react-router@8
```

`web/src/main.tsx` înfășoară aplicația în router:

```tsx
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
```

`web/src/App.tsx` devine tabelul rutelor:

```tsx
// Componenta principala: tabelul rutelor aplicatiei.
// Toate paginile sunt desenate in interiorul Layout (antet + meniu), in locul lui <Outlet />.
function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="studenti" element={<StudentsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
```

Fostul conținut al lui `App` (cardurile și structura facultății) s-a mutat, neschimbat, în `web/src/pages/HomePage.tsx`. Paginile stau în `src/pages/`; componentele refolosite de mai multe pagini, în `src/components/`. Cadrul comun (`web/src/components/Layout.tsx`):

```tsx
// Cadrul comun al paginilor: antetul, meniul si locul (Outlet) in care apare pagina curenta
export function Layout() {
  return (
    <>
      <Header subtitle="Gestiunea studenților și a notelor" />
      <nav className="meniu">
        {/* NavLink primeste clasa "active" cand adresa curenta este a lui */}
        <NavLink to="/" end>
          Acasă
        </NavLink>
        <NavLink to="/studenti">Studenți</NavLink>
      </nav>
      <main>
        <Outlet />
      </main>
    </>
  )
}
```

> [!TIP]
> Vite servește `index.html` pentru orice adresă necunoscută, deci `http://localhost:5173/studenti` funcționează și la reîncărcarea paginii (F5). Pe serverul de producție trebuie făcută aceeași setare; o facem în capitolul 13.

### Rezultat

O adresă necunoscută, de exemplu `http://localhost:5173/nu-exista`, afișează antetul, meniul și mesajul „Pagina nu există”, cu o legătură înapoi la pagina de start.

## 3.5 Navigarea: `Link` și `NavLink`

### Teorie

O legătură HTML obișnuită, `<a href="/studenti">`, cere browserului să încarce pagina de la zero: tot codul JavaScript se încarcă din nou, iar starea aplicației se pierde. **`<Link to="/studenti">`** din React Router desenează tot un `<a>`, dar la clic schimbă doar adresa, iar React afișează noua pagină, fără reîncărcare.

**`<NavLink>`** este un `Link` care știe dacă adresa lui este cea curentă: atunci primește clasa CSS `active`. Este potrivit pentru meniuri. Atributul `end` de pe legătura `/` înseamnă „activ doar pentru exact `/`”; fără el, `/` ar fi activ pentru orice adresă, pentru că toate încep cu `/`.

Legăturile spre server (`/api/stare`) rămân `<a href>` obișnuite: acolo vrem chiar o cerere nouă.

### În proiect

Meniul din `Layout` folosește `NavLink`; stilul legăturii active este în `web/src/index.css`:

```css
/* NavLink adauga clasa "active" legaturii paginii curente */
.meniu a.active {
  opacity: 1;
  font-weight: 600;
  box-shadow: inset 0 -3px 0 #fff;
}
```

Cardul primește o proprietate opțională nouă, `to`: când există, titlul cardului devine legătură (`web/src/components/Card.tsx`):

```tsx
interface CardProps {
  title: string
  description: string
  available?: boolean // optional: lipsa inseamna false
  to?: string // optional: adresa paginii sectiunii; daca exista, titlul devine legatura
}

// Un card de pe pagina de start: o sectiune a aplicatiei
export function Card({ title, description, available = false, to }: CardProps) {
  const ready = available || to !== undefined
  return (
    <section className="card">
      <h2>{to ? <Link to={to}>{title}</Link> : title}</h2>
      <p>{description}</p>
      {/* eticheta apare doar pentru sectiunile care nu exista inca */}
      {!ready && <span className="eticheta">în curând</span>}
    </section>
  )
}
```

Pe pagina de start: `<Card title="Studenți" ... to="/studenti" />`.

> [!NOTE]
> **Observație: proprietăți opționale**
> `to?: string` se citește „`to` poate lipsi”. Tipul lui `to` în funcție este de fapt `string | undefined` (un tip uniune), de aceea îl verificăm (`to ? ... : ...`, `to !== undefined`) înainte să-l folosim. Pentru `available` am dat o **valoare implicită** (`available = false`), deci în funcție este mereu `boolean`.

### Rezultat

Cardul „Studenți” nu mai are eticheta „în curând”, iar titlul lui este o legătură. În meniu, legătura paginii curente este subliniată cu alb (capturile din 3.6).

## 3.6 Starea în adresă: `useSearchParams`

### Teorie

Textul căutat și pagina curentă ar putea sta în `useState`, ca în capitolul 2. Dar atunci adresa ar fi mereu `/studenti`: la reîncărcarea paginii, căutarea s-ar pierde, iar butonul **Înapoi** n-ar întoarce la pagina anterioară a listei. Le punem deci **în adresă**, ca parametri de interogare: `/studenti?cautare=ion&pagina=2`.

Hook-ul **`useSearchParams()`** din React Router întoarce două lucruri, ca `useState`:

```tsx
const [params, setParams] = useSearchParams()
params.get('cautare')                  // textul parametrului sau null, dacă lipsește
setParams({ cautare: 'ion' })          // schimbă adresa în /studenti?cautare=ion
```

Schimbarea adresei redesenează pagina. Adresa devine **sursa adevărului**: componenta citește din ea ce trebuie afișat, iar efectul cere datele de la server de fiecare dată când parametrii se schimbă (lista de dependențe a efectului nu mai este goală).

### În proiect

`web/src/pages/StudentsPage.tsx`, partea de date:

```tsx
const PER_PAGE = 10 // cati studenti afisam pe o pagina

export function StudentsPage() {
  const [params, setParams] = useSearchParams()
  const search = params.get('cautare') ?? '' // ?? = valoarea din dreapta, daca lipseste parametrul
  const page = Number(params.get('pagina') ?? '1') || 1

  const [data, setData] = useState<Page<StudentRow> | null>(null)
  const [error, setError] = useState<string | null>(null)

  // cerem pagina de la server de fiecare data cand se schimba cautarea sau pagina
  useEffect(() => {
    let ignore = false // devine true daca a pornit intre timp o cerere mai noua
    const query = new URLSearchParams({ cautare: search, pagina: String(page), pe_pagina: String(PER_PAGE) })
    getJson<Page<StudentRow>>(`/api/studenti?${query}`)
      .then((r) => {
        if (!ignore) {
          setData(r)
          setError(null)
        }
      })
      .catch((e: Error) => {
        if (!ignore) setError(e.message)
      })
    return () => {
      ignore = true // functia de curatare: raspunsul vechi nu mai trebuie afisat
    }
  }, [search, page])
```

- `?? ''`: dacă parametrul lipsește (`null`), folosim textul gol. `|| 1` acoperă o pagină care nu este număr (`?pagina=abc` dă `NaN`);
- `[search, page]`: efectul rulează la prima afișare și apoi la fiecare schimbare a căutării sau a paginii;
- `new URLSearchParams({...})` construiește șirul de interogare și codifică singur caracterele speciale (spații, `ș`, `&`);
- **funcția de curățare**: funcția întoarsă de efect este apelată de React înainte ca efectul să ruleze din nou. Dacă utilizatorul trece repede de la pagina 1 la pagina 2, răspunsul întârziat al paginii 1 este ignorat și nu acoperă pagina 2.

Interfața (aceeași componentă) schimbă doar adresa:

```tsx
// schimba parametrii din adresa; parametrii goi nu apar in adresa
function changeParams(newSearch: string, newPage: number) {
  const next: Record<string, string> = {}
  if (newSearch) next.cautare = newSearch
  if (newPage > 1) next.pagina = String(newPage)
  setParams(next)
}

// la trimiterea formularului citim textul din campul "cautare" si revenim la pagina 1
function onSubmit(e: FormEvent<HTMLFormElement>) {
  e.preventDefault() // fara reincarcarea paginii
  const text = new FormData(e.currentTarget).get('cautare')
  changeParams(String(text ?? '').trim(), 1)
}
```

Formularul de căutare și butoanele de paginare:

```tsx
<form className="cautare" role="search" onSubmit={onSubmit}>
  {/* key: campul se reface cand se schimba cautarea din adresa (de exemplu, din meniu) */}
  <input key={search} name="cautare" defaultValue={search} placeholder="Caută după nume sau prenume" ... />
  <button type="submit">Caută</button>
  ...
</form>
...
<div className="paginare">
  <button disabled={page <= 1} onClick={() => changeParams(search, page - 1)}>‹ Înapoi</button>
  <span>Pagina {page} din {pages} · {data.total} studenți</span>
  <button disabled={page >= pages} onClick={() => changeParams(search, page + 1)}>Înainte ›</button>
</div>
```

Numărul total de pagini se calculează din răspuns: `Math.max(1, Math.ceil(data.total / PER_PAGE))`. Câmpul de căutare are doar o valoare inițială (`defaultValue`), iar textul îl citim la trimiterea formularului; formularele în care React ține fiecare literă în stare vin în capitolul 5.

> [!NOTE]
> **Observație: `Record<K, V>`**
> `Record<string, string>` este tipul unui obiect cu chei de tip text și valori de tip text, de exemplu `{ cautare: 'ion', pagina: '2' }`. Este util când cheile se adaugă pe rând, ca în `changeParams`. `Record` este un **tip utilitar** din TypeScript; alte tipuri utilitare (`Pick`, `Omit`, `Partial`) apar în capitolele 4 și 5.

> [!NOTE]
> **Observație: `??` față de `||`**
> `a ?? b` dă `b` doar dacă `a` este `null` sau `undefined`. `a || b` dă `b` pentru orice valoare „falsă”: `null`, `undefined`, `0`, `''`, `NaN`, `false`. De aceea `Number(...) || 1` înlocuiește și `NaN`, iar `params.get('cautare') ?? ''` păstrează un text gol așa cum este.

### Rezultat

`http://localhost:5173/studenti`: prima pagină, 10 din cei 20 de studenți, ordonați după nume și prenume. Butonul „Înapoi” este dezactivat:

![Lista studenților, prima pagină](img/03-lista-studentilor.png)

După clic pe „Înainte”, adresa devine `/studenti?pagina=2`, iar numerotarea continuă de la 11:

![A doua pagină a listei](img/03-pagina-2.png)

Căutarea „ion” găsește 4 studenți: trei după prenume (Ionuț, Ionel, Ionel) și unul după nume (Simionescu). Adresa este `/studenti?cautare=ion`; butonul „Toți studenții” șterge căutarea:

![Căutarea „ion”](img/03-cautare.png)

Încercați butonul **Înapoi** al browserului după câteva căutări: fiecare căutare este o adresă nouă în istoric.

## 3.7 Testele

### Teorie

Componentele care folosesc `Link`, `NavLink` sau `useSearchParams` au nevoie de un router. În teste nu există bara de adrese a browserului, deci folosim **`MemoryRouter`**: un router care ține adresa în memorie și pornește de la adresa dată (`initialEntries`).

### În proiect

`api/test/students.e2e-spec.ts` verifică pe baza de test (fragment):

```ts
it('a patra pagina de cate 5: ultimii 5 studenti', async () => {
  const r = await get('/api/studenti?pagina=4&pe_pagina=5').expect(200);
  expect(r.body.elemente.map((s: { nume_student: string }) => s.nume_student)).toEqual([
    'Pavel',
    'Proca',
    'Puiu',
    'Simionescu',
    'Tănase',
  ]);
});
```

plus prima pagină implicită, căutarea fără deosebire de litere („BURL”, „ionel”) și răspunsurile `400` pentru `pagina=abc`, `pagina=0`, `pe_pagina=1000`.

În `web/test/app.test.tsx`, aplicația se desenează la o adresă dată:

```tsx
// MemoryRouter: un router care tine adresa in memorie, potrivit pentru teste
function renderAt(address: string) {
  return render(
    <MemoryRouter initialEntries={[address]}>
      <App />
    </MemoryRouter>,
  )
}
```

Testele noi verifică meniul (legătura activă), legătura cardului „Studenți” și pagina „nu există”. `web/test/students-page.test.tsx` simulează răspunsurile serverului pentru adresele exacte cerute de pagină și apasă butoanele cu `fireEvent`:

```tsx
it('butonul „Înainte” cere pagina a doua', async () => {
  const f = mockFetch({
    '/api/studenti?cautare=&pagina=1&pe_pagina=10': page(first10, 12),
    '/api/studenti?cautare=&pagina=2&pe_pagina=10': page(['B1', 'B2'], 12, 2),
  })
  renderAt('/studenti')
  fireEvent.click(await screen.findByRole('button', { name: 'Înainte ›' }))
  expect(await screen.findByText('B2')).toBeTruthy()
  expect(screen.getByText('Pagina 2 din 2 · 12 studenți')).toBeTruthy()
  expect(f).toHaveBeenLastCalledWith('/api/studenti?cautare=&pagina=2&pe_pagina=10')
})
```

Alte teste: căutarea trimite textul fără spațiile de la capete și revine la pagina 1; o căutare din adresă fără rezultate afișează mesajul potrivit; o eroare a serverului afișează mesajul de eroare.

### Rezultat

```text
Aplicatia api/:
  [OK]   npm test
         Test Files  1 passed (1)
         Tests  1 passed (1)
         Test Files  3 passed (3)
         Tests  9 passed (9)
Aplicatia web/:
  [OK]   npm test
         Test Files  3 passed (3)
         Tests  13 passed (13)
TOATE TESTELE AU TRECUT.
```

## Testează

```powershell
docker compose up -d db
cd api
npm install
npm run start:dev
```

În altă fereastră (`npm install` aduce pachetul nou, `react-router`):

```powershell
cd web
npm install
npm run dev
```

Deschideți `http://localhost:5173`, apoi „Studenți” din meniu. Încercați căutările „bur”, „ion”, „andrie”, „andries” și adresa `http://localhost:5173/api/studenti?pagina=2&pe_pagina=3`. Toate testele, din folderul proiectului: `node tests/ruleaza.mjs`.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `400 Validation failed (numeric string is expected)` | un parametru numeric are o valoare care nu este număr (`?pagina=` gol sau `?pagina=doi`) |
| a doua pagină repetă linii de pe prima | lipsește `orderBy`, sau ordinea nu este unică (doi studenți cu același nume: de aceea ordonăm și după prenume) |
| `useSearchParams() may be used only in the context of a <Router> component` | componenta este desenată fără router: lipsește `<BrowserRouter>` în `main.tsx` sau `<MemoryRouter>` în test |
| la clic pe meniu, pagina se reîncarcă de tot | s-a folosit `<a href>` în loc de `<Link>` / `<NavLink>` |
| legătura „Acasă” este mereu activă | lipsește atributul `end` de pe `<NavLink to="/">` |
| lista nu se schimbă la clic pe „Înainte”, deși adresa s-a schimbat | lipsește `page` (sau `search`) din lista de dependențe a efectului |
| în PowerShell, `curl.exe http://...?a=1&b=2` dă o eroare | adresa nu este între ghilimele, iar PowerShell interpretează `&` |

## Lucrează singur

Pornind de la `etapa-03`:

1. Adăugați în listă coloana „Data nașterii” (câmpul `data_nasterii`), afișată ca `21.03.2004`.
2. Pregătiți capitolul 4: adăugați ruta `GET /api/studenti/:id`, care întoarce datele unui student și grupele în care a fost înscris, și pagina `/studenti/:id`. Numele din listă devin legături spre această pagină. Verificați cu testele din `etapa-04`.

## Întrebări de verificare

1. Care este diferența dintre calea unei adrese și parametrii de interogare? Dați un exemplu din aplicație.
2. Ce se întâmplă, pas cu pas, la cererea `GET /api/studenti?pagina=abc`?
3. De ce paginarea are nevoie de două interogări?
4. Ce rol are `<Outlet />` în `Layout`?
5. De ce ținem căutarea și pagina în adresă și nu în `useState`?
6. Ce problemă rezolvă funcția de curățare a efectului din `StudentsPage`?

<details>
<summary>Răspunsuri</summary>

1. Calea alege resursa, iar parametrii de interogare spun cum o vrem. În `/api/studenti?cautare=bur&pagina=2`, calea `/api/studenti` cere lista studenților, iar `cautare` și `pagina` o filtrează și aleg pagina.
2. NestJS găsește ruta `findAll`, apoi trece valoarea `"abc"` prin `DefaultValuePipe` (nu se schimbă, parametrul există) și prin `ParseIntPipe`, care nu o poate transforma în număr și aruncă o excepție. Metoda controlerului nu mai este apelată, iar clientul primește `400 Bad Request` cu mesajul „Validation failed (numeric string is expected)”.
3. O interogare aduce doar liniile paginii (`skip`/`take`); a doua (`count`) numără toate liniile care respectă filtrul, ca interfața să poată calcula numărul de pagini.
4. Este locul în care ruta părinte (`Layout`, cu antetul și meniul) afișează ruta copil potrivită adresei: `HomePage`, `StudentsPage` sau `NotFoundPage`. Cadrul comun se scrie o singură dată.
5. Adresa se păstrează la reîncărcarea paginii, poate fi trimisă altcuiva și intră în istoricul browserului, deci butonul Înapoi funcționează. Starea din `useState` se pierde la reîncărcare.
6. Dacă parametrii se schimbă înainte să sosească răspunsul cererii anterioare, React apelează funcția de curățare, care marchează cererea veche ca depășită (`ignore = true`). Răspunsul ei, sosit mai târziu, nu mai înlocuiește datele cererii noi.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-02 etapa-03 --stat
```

- `api/`: modulul `students/` (controler, serviciu, modul), testul `test/students.e2e-spec.ts`; `AppModule` importă `StudentsModule`;
- `web/`: dependența `react-router`; `main.tsx` (router), `App.tsx` (rutele), `components/Layout.tsx`, `pages/` (`HomePage`, `StudentsPage`, `NotFoundPage`), `Card` cu proprietatea `to`, tipurile `Page<T>` și `StudentRow` în `api.ts`, stilurile meniului și ale tabelului; testele `app.test.tsx` (cu `MemoryRouter`) și `students-page.test.tsx`;
- `tests/structura/03_lista-studentilor.test.mjs`, capturile `docs/img/03-*.png`.
