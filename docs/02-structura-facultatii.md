# 2. Structura facultății, din baza de date

## Obiectivul etapei

Conectăm serverul la baza de date PostgreSQL cu **Prisma** și afișăm pe pagina de start structura facultății: domeniile, specializările și grupele, citite din baza de date. Pe server învățăm ce sunt **serviciile** și **injectarea dependențelor**; în interfață învățăm cum ține o componentă React **starea** și cum cere date de la server cu un **efect**.

## Ce trebuie să știi dinainte

- [Etapa 0](00-introducere.md): baza `estudent` pornește cu `docker compose up -d db`; tabelele `domenii`, `specializari`, `grupe`; contul `estudent_app`.
- [Capitolul 1](01-primul-server-si-prima-pagina.md): module, controlere, rute; componente, JSX, props; proxy-ul Vite.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - instalezi Prisma și generezi schema Prisma din baza de date existentă (`prisma db pull`);
> - scrii un serviciu care citește datele și îl injectezi în controler;
> - adaugi rutele `GET /api/domenii`, `/api/specializari`, `/api/grupe`;
> - scrii o componentă React care cere datele, le ține în stare și le afișează ca listă.

## 2.1 Prisma: accesul la baza de date

### Teorie

Serverul poate trimite bazei de date comenzi SQL scrise de mână, dar atunci trebuie să transformăm singuri fiecare linie a rezultatului într-un obiect TypeScript și să ținem minte numele și tipul fiecărei coloane. Un **ORM** (*Object-Relational Mapping*) face această legătură automat: fiecare tabelă devine un **model**, fiecare linie devine un obiect, iar interogările se scriu ca apeluri de metode.

**Prisma** este ORM-ul folosit în acest curs. Are trei piese:

1. **schema Prisma** (`prisma/schema.prisma`): descrierea tabelelor (modele, câmpuri, relații);
2. **Prisma Client**: o bibliotecă TypeScript **generată** din schemă, cu câte o proprietate pentru fiecare tabelă (`prisma.domenii`, `prisma.studenti` ...) și tipuri exacte pentru fiecare câmp;
3. **Prisma CLI**: comenzile `prisma db pull`, `prisma generate` și altele.

Baza noastră există deja (o creează scripturile din `sql/`), deci lucrăm **database-first**: Prisma citește structura bazei și scrie singur schema. Comanda se numește `db pull` („trage” structura din bază). Varianta inversă, *code-first* (scriem schema, iar Prisma creează tabelele cu `prisma migrate`), nu o folosim.

### În proiect

Din `api/`, cu baza pornită (`docker compose up -d db` din folderul proiectului):

```powershell
npm install @prisma/client@7 @prisma/adapter-pg@7 pg dotenv
npm install -D prisma@7 @types/pg
npx prisma init --datasource-provider postgresql --output ../src/generated/prisma
```

| Pachet | Rolul |
|---|---|
| `prisma` | CLI-ul (doar în dezvoltare: `-D`) |
| `@prisma/client` | clientul folosit de server |
| `@prisma/adapter-pg`, `pg` | driverul PostgreSQL prin care Prisma 7 vorbește cu baza |
| `dotenv` | citește variabilele din fișierul `.env` |

`prisma init` creează `prisma/schema.prisma`, fișierul de configurare `prisma7.config.ts`, un `.env` cu o adresă de exemplu și un `.gitignore`. Ca și Nest CLI, adaugă instrucțiuni pentru asistenții AI (`.claude/`, `.windsurf/`, `.agents/`, `skills-lock.json`); le putem șterge, iar `.gitignore` din rădăcină le exclude oricum.

Adresa bazei de date o punem în `api/.env`. Modelul ei este în `api/.env.example`, care intră în Git:

```text
DATABASE_URL="postgresql://estudent_app:estudent_app_parola@localhost:5440/estudent"
```

Forma adresei: `postgresql://utilizator:parola@calculator:port/baza`. Folosim contul `estudent_app` (etapa 0, principiul privilegiului minim) și portul 5440 din `docker-compose.yml`.

```powershell
copy .env.example .env
```

În `prisma/schema.prisma` adăugăm o setare generatorului (`importFileExtension = "js"`), cerută de modulele ES ale proiectului NestJS, apoi generăm schema și clientul:

```powershell
npx prisma db pull
npx prisma generate
```

> [!WARNING]
> **`.env` nu intră în Git.** Fișierul conține parole și setări ale calculatorului vostru. În Git punem doar modelul, `.env.example`. Dacă ați schimbat portul bazei (`DB_PORT` în etapa 0), schimbați-l și în `DATABASE_URL`.

### Rezultat

`prisma db pull` a scris în schemă câte un model pentru fiecare tabelă. Modelul `grupe`:

```prisma
model grupe {
  pk_grupa        Int              @id(map: "pk_grupe") @default(autoincrement())
  cod_grupa       String           @db.VarChar(10)
  descriere_grupa String?          @db.VarChar(50)
  pk_specializare Int
  pk_an_studiu    Int
  ani_studiu      ani_studiu       @relation(fields: [pk_an_studiu], references: [pk_an_studiu], onDelete: NoAction, onUpdate: NoAction, map: "fk_grupe_an_stud")
  specializari    specializari     @relation(fields: [pk_specializare], references: [pk_specializare], onDelete: NoAction, onUpdate: NoAction, map: "fk_grupe_spec")
  studenti_grupe  studenti_grupe[]

  @@index([pk_an_studiu], map: "ix_grupe_an_stud")
  @@index([pk_specializare], map: "ix_grupe_spec")
}
```

- coloanele devin câmpuri cu tipuri Prisma: `integer` → `Int`, `varchar` → `String`, `date` → `DateTime`;
- `String?` înseamnă că valoarea poate lipsi (coloana acceptă `NULL`);
- cheile străine devin **câmpuri de relație** (`specializari`, `ani_studiu`), iar în sens invers apar listele (`studenti_grupe[]`). Le folosim în capitolul 4;
- numele constrângerilor din SQL (`pk_grupe`, `fk_grupe_spec`) sunt păstrate în `map: "..."`.

`db pull` afișează și câteva avertismente: constrângerile `CHECK` (de exemplu `ck_note_interval`) și comentariile tabelelor nu pot fi descrise în schema Prisma. Ele rămân în baza de date și funcționează mai departe; avertismentele contează doar pentru *code-first*.

```text
✔ Generated Prisma Client (7.10.1) to .\src\generated\prisma in 403ms
```

Clientul generat stă în `src/generated/prisma/` și **nu** intră în Git: se regenerează oricând din schemă. De aceea `package.json` are scripturile `pretest` și `prebuild` cu `prisma generate`: npm le rulează automat înaintea testelor și a compilării.

## 2.2 Serviciile și injectarea dependențelor

### Teorie

În capitolul 1, controlerul a construit singur răspunsul. Când apare baza de date, controlerul ar trebui să știe și cum se fac interogările, iar codul s-ar amesteca. NestJS împarte munca:

- **controlerul** se ocupă de HTTP: ce rută, ce parametri, ce cod de răspuns;
- **serviciul** se ocupă de date și de reguli: interogări, calcule, verificări.

Serviciul este un **provider** („furnizor”): o clasă marcată cu `@Injectable()`, pe care NestJS o creează o singură dată și o dă oricui are nevoie de ea. Mecanismul se numește **injectarea dependențelor** (*dependency injection*, DI): o clasă își declară dependențele ca parametri ai constructorului, iar NestJS le creează și le transmite. Nu scriem nicăieri `new FacultyService(...)`.

```text
NestJS creează:   PrismaService ──► FacultyService ──► FacultyController
                  (o singură dată)   (primește Prisma)   (primește serviciul)
```

Avantajele: fiecare clasă are o singură sarcină; aceeași instanță este folosită peste tot (o singură conexiune la bază); la teste putem înlocui o dependență cu una simulată (capitolul 7).

### În proiect

**PrismaService** este clientul Prisma, transformat în provider NestJS. `src/prisma/prisma.service.ts`:

```ts
// Un singur client Prisma pentru toata aplicatia, injectat in servicii.
// Clasa mosteneste PrismaClient, deci are toate metodele lui: this.prisma.studenti.findMany() ...
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // adaptorul "pg" este driverul PostgreSQL; adresa bazei vine din variabila DATABASE_URL
    super({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  }

  // apelata de NestJS la pornire: deschidem conexiunea la baza de date
  async onModuleInit() {
    await this.$connect();
  }

  // apelata de NestJS la oprire: inchidem conexiunea
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
```

Modulul lui este **global**, ca orice alt modul să-l poată folosi fără să-l importe (`src/prisma/prisma.module.ts`):

```ts
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

Serviciul structurii facultății (`src/faculty/faculty.service.ts`):

```ts
@Injectable()
export class FacultyService {
  // NestJS ne da (injecteaza) PrismaService; nu il cream noi cu "new"
  constructor(private readonly prisma: PrismaService) {}

  findDomains() {
    return this.prisma.domenii.findMany({ orderBy: { cod_domeniu: 'asc' } });
  }

  findSpecializations() {
    return this.prisma.specializari.findMany({ orderBy: { cod_specializare: 'asc' } });
  }

  findGroups() {
    return this.prisma.grupe.findMany({ orderBy: { cod_grupa: 'asc' } });
  }
}
```

`findMany` citește toate liniile tabelei; `orderBy` este echivalentul lui `ORDER BY` din SQL. Prisma scrie singur interogarea: `SELECT ... FROM domenii ORDER BY cod_domeniu ASC`.

Controlerul primește serviciul tot prin constructor (`src/faculty/faculty.controller.ts`):

```ts
@Controller()
export class FacultyController {
  constructor(private readonly faculty: FacultyService) {}

  // GET /api/domenii
  @Get('domenii')
  findDomains() {
    return this.faculty.findDomains();
  }

  // GET /api/specializari
  @Get('specializari')
  findSpecializations() {
    return this.faculty.findSpecializations();
  }

  // GET /api/grupe
  @Get('grupe')
  findGroups() {
    return this.faculty.findGroups();
  }
}
```

`@Controller()` fără adresă înseamnă că fiecare metodă își dă singură adresa completă. Modulul declară controlerul și serviciul (`src/faculty/faculty.module.ts`):

```ts
@Module({
  controllers: [FacultyController],
  providers: [FacultyService],
})
export class FacultyModule {}
```

iar `AppModule` importă `PrismaModule`, `StatusModule` și `FacultyModule`. În `main.ts`, prima linie este `import 'dotenv/config';`: citește `.env` înainte ca `PrismaService` să caute `DATABASE_URL`.

> [!NOTE]
> **Observație: constructorul și proprietățile din parametri**
> **Constructorul** este metoda specială apelată când se creează un obiect. În TypeScript, scrierea `constructor(private readonly prisma: PrismaService) {}` face trei lucruri deodată: declară proprietatea `prisma`, o face **privată** (vizibilă doar în clasă, nu și din afară) și **readonly** (nu mai poate fi schimbată după creare), și îi dă valoarea primită. Varianta lungă ar fi o declarație `private readonly prisma: PrismaService;` plus `this.prisma = prisma;` în constructor.

> [!NOTE]
> **Observație: moștenirea (`extends`) și interfețele (`implements`)**
> `PrismaService extends PrismaClient` înseamnă că `PrismaService` **moștenește** tot ce are `PrismaClient` (proprietățile `domenii`, `studenti`, metodele `$connect` ...) și adaugă ce îi trebuie lui NestJS. `super(...)` apelează constructorul clasei părinte. `implements OnModuleInit` este o promisiune verificată de compilator: clasa are metoda `onModuleInit()`, pe care NestJS o apelează la pornire.

### Rezultat

La pornire, NestJS arată modulele încărcate și noile rute:

```text
LOG [InstanceLoader] PrismaModule dependencies initialized +0ms
LOG [InstanceLoader] StatusModule dependencies initialized +0ms
LOG [InstanceLoader] FacultyModule dependencies initialized +1ms
LOG [RoutesResolver] FacultyController {/api}: +0ms
LOG [RouterExplorer] Mapped {/api/domenii, GET} route +2ms
LOG [RouterExplorer] Mapped {/api/specializari, GET} route +1ms
LOG [RouterExplorer] Mapped {/api/grupe, GET} route +0ms
```

```text
PS> curl.exe http://localhost:3000/api/domenii
[{"pk_domeniu":2,"cod_domeniu":"CTI","descriere_domeniu":"Calculatoare și tehnologia informației"},{"pk_domeniu":1,"cod_domeniu":"IE","descriere_domeniu":"Inginerie electrică"}]
```

![Răspunsul rutei /api/domenii în browser](img/02-api-domenii.png)

Câmpurile JSON au exact numele coloanelor din baza de date.

## 2.3 Așteptarea rezultatelor: `async`, `await` și `Promise`

### Teorie

O interogare durează: cererea pleacă spre baza de date, iar răspunsul vine după câteva milisecunde. Între timp, serverul poate trata alte cereri. De aceea `findMany` nu întoarce direct lista, ci o **promisiune** (`Promise`): un obiect care va primi rezultatul mai târziu.

- Într-o funcție `async`, `await promisiune` așteaptă rezultatul fără să blocheze serverul.
- Un controler poate întoarce direct promisiunea; NestJS o așteaptă și trimite rezultatul ca JSON.
- Dacă operația eșuează, promisiunea este **respinsă**, iar `await` aruncă o excepție, pe care o putem prinde cu `try ... catch`.

### În proiect

Metodele serviciului întorc promisiunile date de Prisma; controlerul le întoarce mai departe. Tipul exact îl deduce TypeScript din schema Prisma: `findDomains()` întoarce un `Promise` cu o listă de obiecte `{ pk_domeniu: number; cod_domeniu: string; descriere_domeniu: string | null }`. Dacă scriem greșit numele unui câmp, de exemplu `orderBy: { cod: 'asc' }`, editorul îl subliniază imediat.

> [!NOTE]
> **Observație: `Promise<T>` și tipurile generice**
> `Promise<T>` se citește „promisiune care va da o valoare de tipul T”: `Promise<number>` dă un număr, `Promise<Domain[]>` dă o listă de domenii. `T` este un **parametru de tip**: același tip `Promise` merge pentru orice rezultat. Tipurile cu parametri se numesc **generice**; le scriem singuri în capitolul 8.

### Rezultat

Interfața (2.5) folosește același mecanism în browser: `fetch` întoarce o promisiune, iar `await` așteaptă răspunsul serverului.

## 2.4 Starea unei componente: `useState`

### Teorie

O componentă React este o funcție apelată de fiecare dată când pagina trebuie redesenată. Variabilele obișnuite din funcție se pierd între apeluri. Ca să țină minte date (lista primită de la server, un mesaj de eroare), componenta folosește **starea**:

```tsx
const [loading, setLoading] = useState(true)
```

- `loading` este valoarea curentă (la început, `true`);
- `setLoading(false)` schimbă valoarea **și** cere lui React să redeseneze componenta.

Funcțiile care încep cu `use` (`useState`, `useEffect`) se numesc **hook-uri** („cârlige”) și se apelează doar la începutul componentei, nu în condiții sau bucle.

### În proiect

`web/src/components/FacultyStructure.tsx` are cinci variabile de stare:

```tsx
// starea componentei: datele primite, daca se incarca, eventuala eroare
const [domains, setDomains] = useState<Domain[]>([])
const [specializations, setSpecializations] = useState<Specialization[]>([])
const [groups, setGroups] = useState<Group[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)
```

Tipurile datelor (`Domain`, `Specialization`, `Group`) sunt în `web/src/api.ts`, cu aceleași nume de câmpuri ca răspunsurile serverului:

```ts
export interface Group {
  pk_grupa: number
  cod_grupa: string
  descriere_grupa: string | null
  pk_specializare: number
  pk_an_studiu: number
}
```

> [!NOTE]
> **Observație: tipuri uniune și `null`**
> `string | null` este un **tip uniune**: valoarea este fie un text, fie `null`. Starea `error` este `null` cât timp totul merge bine și primește un mesaj când apare o problemă. TypeScript ne obligă să tratăm ambele cazuri: nu putem folosi `error.length` fără să verificăm întâi că `error` nu este `null`.

### Rezultat

Cât timp `loading` este `true`, componenta afișează „Se încarcă structura facultății...”; după răspuns, afișează datele.

## 2.5 Efectele: cererea datelor de la server

### Teorie

Desenarea unei componente trebuie să fie „curată”: doar calculează ce se afișează. Operațiile cu efecte în afara componentei (o cerere la server, un cronometru) se pun într-un **efect**:

```tsx
useEffect(() => {
  // codul de aici ruleaza DUPA afisare
}, [])
```

Al doilea argument, lista de **dependențe**, spune când se rulează din nou efectul. Lista goală `[]` înseamnă: o singură dată, după prima afișare. Fluxul complet:

```text
1. prima afișare: loading = true → „Se încarcă...”
2. efectul pornește cererile fetch
3. sosesc răspunsurile → setDomains(...), setLoading(false)
4. React redesenează componenta cu datele
```

### În proiect

```tsx
// efectul ruleaza dupa prima afisare: cere datele de la server
useEffect(() => {
  async function load() {
    try {
      // cele trei cereri pornesc in paralel; asteptam sa se termine toate
      const [d, s, g] = await Promise.all([
        getJson<Domain[]>('/api/domenii'),
        getJson<Specialization[]>('/api/specializari'),
        getJson<Group[]>('/api/grupe'),
      ])
      setDomains(d)
      setSpecializations(s)
      setGroups(g)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }
  load()
}, []) // [] = o singura data, la prima afisare
```

- `Promise.all([...])` pornește cele trei cereri în paralel și așteaptă să se termine toate;
- `try ... catch ... finally`: dacă o cerere eșuează, afișăm eroarea; în orice caz, încărcarea s-a terminat.

Funcția `getJson` din `web/src/api.ts` cere un JSON și transformă un răspuns cu cod de eroare într-o excepție:

```ts
export async function getJson<T>(url: string): Promise<T> {
  const raspuns = await fetch(url)
  if (!raspuns.ok) {
    throw new Error(`Serverul a răspuns ${raspuns.status} la ${url}`)
  }
  return (await raspuns.json()) as T
}
```

`fetch` nu aruncă excepție la un răspuns `404` sau `500`, ci doar dacă serverul nu poate fi contactat. De aceea verificăm `raspuns.ok` (adevărat pentru codurile 200–299).

> [!NOTE]
> **Observație: efectul rulează de două ori în dezvoltare**
> În modul dezvoltare, `<StrictMode>` (din `main.tsx`) afișează fiecare componentă de două ori, ca să descopere efectele scrise greșit. De aceea, în fila **Network** a browserului (F12) vedeți cererile de două ori. În build-ul de producție (capitolul 13) apar o singură dată. Nu este o greșeală a codului nostru.

### Rezultat

Fila **Network** a browserului arată cele trei cereri, `domenii`, `specializari`, `grupe`, trimise prin proxy-ul Vite către server.

## 2.6 Liste și chei

### Teorie

Ca să afișăm o listă, transformăm fiecare element al ei într-un element JSX cu metoda `map` a listelor. Fiecare element primește un atribut **`key`**, unic în listă: React îl folosește ca să știe ce element s-a schimbat, s-a adăugat sau s-a șters, fără să redeseneze toată lista. Cheia potrivită este cheia primară din baza de date.

```tsx
{domains.map((d) => <li key={d.pk_domeniu}>{d.cod_domeniu}</li>)}
```

### În proiect

Structura se construiește în interfață: pentru fiecare domeniu, specializările lui (`filter` după `pk_domeniu`), iar pentru fiecare specializare, grupele ei:

```tsx
return (
  <div className="structura">
    {domains.map((d) => (
      <section key={d.pk_domeniu} className="domeniu">
        <h3>
          {d.cod_domeniu} <span className="slab">– {d.descriere_domeniu}</span>
        </h3>
        <ul>
          {specializations
            .filter((s) => s.pk_domeniu === d.pk_domeniu)
            .map((s) => (
              <li key={s.pk_specializare}>
                <strong>{s.cod_specializare}</strong> {s.descriere_specializare}
                <div className="grupe">
                  {groups
                    .filter((g) => g.pk_specializare === s.pk_specializare)
                    .map((g) => (
                      <span key={g.pk_grupa} className="grupa">
                        {g.cod_grupa}
                      </span>
                    ))}
                </div>
              </li>
            ))}
        </ul>
      </section>
    ))}
  </div>
)
```

Pe pagina de start (`App.tsx`), cardul „Structura facultății” primește `available`, iar sub carduri apare componenta `<FacultyStructure />`.

> [!NOTE]
> **Observație: funcții săgeată, `map` și `filter`**
> `(d) => d.cod_domeniu` este o **funcție săgeată** (*arrow function*): o funcție scurtă, fără nume, cu parametrul `d`. `filter` păstrează elementele pentru care funcția întoarce `true`; `map` transformă fiecare element. Niciuna nu modifică lista originală: amândouă întorc o listă nouă.

### Rezultat

![Pagina de start cu structura facultății, citită din baza de date](img/02-structura-facultatii.png)

Datele vin din PostgreSQL: dacă adăugăm o grupă în baza de date (`INSERT INTO grupe ...` în psql) și reîncărcăm pagina, grupa apare imediat.

## 2.7 Testele

### Teorie

Testele e2e ale serverului au nevoie acum de baza de date. Nu folosesc baza de lucru (pe care o modificăm în timpul lucrului), ci baza de test `estudent-app-test`, pornită de `tests/ruleaza.mjs` din aceleași scripturi: datele sunt mereu cele din `sql/02_date.sql`, deci rezultatele se pot verifica exact.

Testele interfeței nu au nevoie de server: înlocuiesc funcția `fetch` cu una **simulată** (*mock*), care întoarce date pregătite.

### În proiect

`api/test/faculty.e2e-spec.ts` (fragment):

```ts
it('GET /api/domenii: cele doua domenii, ordonate dupa cod', async () => {
  const r = await request(app.getHttpServer()).get('/api/domenii').expect(200);
  expect(r.body.map((d: { cod_domeniu: string }) => d.cod_domeniu)).toEqual(['CTI', 'IE']);
});
```

`api/vitest.config.e2e.ts` încarcă `.env` înaintea testelor (`setupFiles: ['dotenv/config']`). Variabila `DATABASE_URL` setată de `tests/ruleaza.mjs` are prioritate față de `.env`, deci testele rulate de script folosesc baza de test.

În `web/test/fetch-mock.ts`, funcția `mockFetch` înlocuiește `fetch` cu o funcție care răspunde cu JSON-ul pregătit pentru fiecare adresă și cu `404` pentru restul. Testul componentei (`web/test/faculty-structure.test.tsx`, fragment):

```tsx
it('arata mesajul de incarcare, apoi domeniile, specializarile si grupele', async () => {
  const f = mockFetch({ '/api/domenii': domenii, '/api/specializari': specializari, '/api/grupe': grupe })
  render(<FacultyStructure />)
  expect(screen.getByText(/Se încarcă/)).toBeTruthy()

  // findBy... asteapta pana apare elementul (raspunsurile sosesc asincron)
  expect(await screen.findByRole('heading', { name: /IE/ })).toBeTruthy()
  expect(screen.getByText('6403')).toBeTruthy()
  expect(f).toHaveBeenCalledTimes(3)
})
```

Un al doilea test verifică mesajul de eroare când serverul răspunde cu `404`.

### Rezultat

```text
Aplicatia api/:
  [OK]   npm test
         Test Files  1 passed (1)
         Tests  1 passed (1)
         Test Files  2 passed (2)
         Tests  5 passed (5)
Aplicatia web/:
  [OK]   npm test
         Test Files  2 passed (2)
         Tests  5 passed (5)
TOATE TESTELE AU TRECUT.
```

## Testează

```powershell
docker compose up -d db
cd api
copy .env.example .env
npm install
npm run start:dev
```

În altă fereastră:

```powershell
cd web
npm install
npm run dev
```

Deschideți `http://localhost:5173`: sub carduri apare structura facultății. Încercați și `http://localhost:5173/api/grupe`. Toate testele, din folderul proiectului: `node tests/ruleaza.mjs`.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `P1001: Can't reach database server at localhost:5440` | baza nu este pornită (`docker compose up -d db`) sau portul din `.env` este greșit |
| `password authentication failed for user "estudent_app"` | parola sau utilizatorul din `DATABASE_URL` sunt greșite |
| `Cannot find module '../generated/prisma/client.js'` | clientul nu a fost generat: `npx prisma generate` |
| `Nest can't resolve dependencies of the FacultyService (?)` | serviciul cere un provider pe care niciun modul nu îl oferă (de exemplu, lipsește `PrismaModule` din `AppModule`) |
| pagina rămâne la „Se încarcă...” | efectul nu apelează `setLoading(false)` pe toate drumurile (de aceea folosim `finally`) |
| avertismentul „Each child in a list should have a unique key prop” | lipsește `key` pe elementul întors de `map` |

## Lucrează singur

Pornind de la `etapa-02`:

1. Adăugați ruta `GET /api/ani-universitari` (anii universitari, ordonați după cod) și afișați-i pe pagina de start, sub structura facultății.
2. Pregătiți capitolul 3: adăugați ruta `GET /api/studenti`, care întoarce studenții ordonați după nume și prenume, și o pagină care îi afișează într-un tabel. Verificați cu testele din `etapa-03`.

## Întrebări de verificare

1. Ce face `prisma db pull` și de ce nu scriem schema Prisma de mână?
2. Ce împărțire a muncii există între controler și serviciu?
3. Cine creează obiectul `FacultyService` și cum ajunge el în controler?
4. De ce cererea la server se face într-un `useEffect` și nu direct în corpul componentei?
5. La ce folosește atributul `key` în liste?

<details>
<summary>Răspunsuri</summary>

1. Citește structura bazei existente (tabele, coloane, chei, relații) și scrie modelele în `schema.prisma`. Baza este creată de scripturile SQL, deci ea este sursa adevărului; schema scrisă de mână ar putea diferi de bază.
2. Controlerul tratează partea HTTP (rute, parametri, coduri de răspuns); serviciul conține accesul la date și regulile aplicației și nu știe nimic despre HTTP.
3. NestJS, prin injectarea dependențelor: vede în constructorul controlerului parametrul de tip `FacultyService`, creează serviciul (cu `PrismaService` în constructorul lui) și îl transmite. Există o singură instanță în toată aplicația.
4. Corpul componentei se execută la fiecare desenare; o cerere pusă acolo s-ar repeta la nesfârșit (răspunsul schimbă starea, starea redesenează, desenarea trimite o cerere nouă). Efectul cu `[]` rulează o singură dată, după prima afișare.
5. Îi spune lui React care element din listă corespunde cărei date, ca la o schimbare să actualizeze doar elementele modificate. Cheia trebuie să fie unică și stabilă (cheia primară), nu poziția în listă.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-01 etapa-02 --stat
```

- `api/`: Prisma (`prisma/schema.prisma`, `prisma7.config.ts`, `.env.example`), modulele `prisma/` și `faculty/`, testul `test/faculty.e2e-spec.ts`; `main.ts` citește `.env`;
- `web/`: `src/api.ts`, componenta `FacultyStructure`, testele cu `fetch` simulat;
- `tests/structura/02_structura-facultatii.test.mjs`.
