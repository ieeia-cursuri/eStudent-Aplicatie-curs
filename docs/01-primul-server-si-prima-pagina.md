# 1. Primul server și prima pagină

## Obiectivul etapei

Creăm cele două programe ale aplicației: serverul **NestJS** (folderul `api/`) și interfața **React** cu **Vite** (folderul `web/`). La final, serverul răspunde la adresa `/api/stare`, iar browserul afișează pagina de start eStudent. Învățăm, în paralel, cum este organizat un server NestJS (module, controlere, rute) și cum este construită o pagină React (componente, JSX, props).

## Ce trebuie să știi dinainte

- [Etapa 0](00-introducere.md): Node.js, Docker și Git instalate; arhitectura aplicației (browser → server → bază de date).
- Baza de date nu este folosită încă; o conectăm în capitolul 2.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - creezi proiectul NestJS cu generatorul oficial și înțelegi fișierele lui;
> - scrii primul controler, cu ruta `GET /api/stare`;
> - creezi proiectul React cu Vite și scrii primele componente (`Header`, `Card`);
> - legi cele două proiecte prin *proxy*-ul Vite;
> - rulezi testele serverului și ale interfeței.

## 1.1 Proiectul NestJS

### Teorie

**NestJS** este un *framework* (cadru de lucru) pentru servere scrise în TypeScript, care rulează pe Node.js. Un framework ne dă o structură gata făcută: noi scriem doar părțile specifice aplicației, iar NestJS se ocupă de restul (pornirea serverului HTTP, citirea cererilor, trimiterea răspunsurilor în JSON).

Un proiect NestJS se creează cu generatorul **Nest CLI** (*Command Line Interface*). Comanda `npx` descarcă și rulează un program din registrul npm fără să-l instaleze permanent.

### În proiect

Din folderul proiectului (`eStudent-Aplicatie-curs`):

```powershell
npx @nestjs/cli@12 new api --package-manager npm --skip-git --strict
cd api
```

- `new api` creează folderul `api/`;
- `--skip-git`: repository-ul Git există deja, în folderul părinte;
- `--strict`: TypeScript verifică strict tipurile (prinde mai multe greșeli).

Generatorul NestJS 12 adaugă și lucruri de care nu avem nevoie, pe care le scoatem:

- **`@nestjs/observe`** trimite date despre aplicație (telemetrie) unui serviciu extern, după crearea unui cont. Într-un laborator nu vrem ca aplicația să trimită date în afara calculatorului;
- **`@nestjs/mau`** și scriptul `deploy` publică aplicația pe platforma NestJS;
- `AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/` sunt instrucțiuni pentru asistenții AI de programare.

```powershell
npm uninstall @nestjs/observe @nestjs/mau
Remove-Item AGENTS.md, CLAUDE.md, README.md
Remove-Item -Recurse .agents, .claude
```

Apoi scoatem din `src/app.module.ts` importul `createObserveModule` și blocul `ObserveModule.forRoot(...)`, iar din `src/main.ts` opțiunea `instrument: ObserveInstrument`. Din `package.json` scoatem scriptul `"deploy"`. `.gitignore` din rădăcina proiectului exclude oricum fișierele asistenților.

Fișierele importante ale proiectului:

| Fișier | Rolul |
|---|---|
| `package.json` | numele proiectului, pachetele (dependențele) și scripturile `npm run ...` |
| `tsconfig.json` | setările compilatorului TypeScript |
| `nest-cli.json` | setările Nest CLI |
| `src/main.ts` | punctul de pornire: creează aplicația și pornește serverul HTTP |
| `src/app.module.ts` | modulul rădăcină |
| `test/` | testele e2e (le vedem în 1.7) |

### Rezultat

```text
PS> npm run start:dev
[11:21:59 PM] Starting compilation in watch mode...
[11:22:02 PM] Found 0 errors. Watching for file changes.
[Nest] 199140  - 12/10/2026, 11:22:03 PM     LOG [NestFactory] Starting Nest application...
[Nest] 199140  - 12/10/2026, 11:22:03 PM     LOG [NestApplication] Nest application successfully started +2ms
```

`start:dev` pornește serverul în modul *watch*: la fiecare salvare a unui fișier, codul se recompilează și serverul repornește singur.

> [!NOTE]
> **Observație: TypeScript și JavaScript**
> Node.js și browserele rulează **JavaScript**. **TypeScript** este JavaScript plus **tipuri**: scriem `let nota: number = 9`, iar compilatorul (`tsc`) verifică, înainte de rulare, că nu punem din greșeală un text într-o variabilă numerică. Apoi șterge tipurile și produce JavaScript obișnuit (în `api/dist/`). Greșelile de tip apar în editor, cu roșu, înainte să pornim programul.

## 1.2 Module și controlere

### Teorie

O aplicație NestJS este împărțită în **module**. Un modul grupează tot ce ține de o funcționalitate: de exemplu, modulul `studenti` va conține ruta, regulile și accesul la date pentru studenți. **Modulul rădăcină** (`AppModule`) le adună pe toate.

Un **controler** primește cererile HTTP pentru o anumită adresă și întoarce răspunsul. Fiecare metodă a controlerului, marcată cu un **decorator** HTTP (`@Get()`, `@Post()` ...), tratează o **rută**: o combinație *metodă HTTP + adresă*.

```text
cerere:  GET /api/stare
              │    └── @Controller('stare')  → controlerul StatusController
              └── prefixul global 'api'
         metoda getStatus(), marcată cu @Get()  →  răspuns JSON
```

Ce întoarce metoda (un obiect) este transformat automat de NestJS în JSON, cu codul de stare `200 OK`.

### În proiect

Generăm modulul și controlerul cu Nest CLI (din `api/`):

```powershell
npx nest generate module status
npx nest generate controller status
```

Generatorul creează `src/status/status.module.ts`, `src/status/status.controller.ts` (cu un test, `status.controller.spec.ts`) și adaugă `StatusModule` în `imports` din `AppModule`. Numele folderului și al claselor sunt în engleză (regula proiectului pentru identificatori), dar adresa rutei este în română.

`src/status/status.controller.ts`:

```ts
import { Controller, Get } from '@nestjs/common';
import type { ServerStatus } from './server-status.js';

// Controlerul raspunde la cererile care incep cu /api/stare.
@Controller('stare')
export class StatusController {
  // GET /api/stare: serverul spune ca functioneaza
  @Get()
  getStatus(): ServerStatus {
    return {
      aplicatie: 'eStudent',
      versiune: '0.1.0',
      ora: new Date().toISOString(),
    };
  }
}
```

`src/status/status.module.ts` declară controlerul:

```ts
@Module({
  controllers: [StatusController],
})
export class StatusModule {}
```

iar `src/app.module.ts`, modulul rădăcină, importă modulul `stare`:

```ts
@Module({
  imports: [StatusModule],
})
export class AppModule {}
```

Am șters exemplul „Hello World” al generatorului (`app.controller.ts`, `app.service.ts` și testul lor).

> [!NOTE]
> **Observație: decoratori**
> `@Controller('stare')`, `@Get()` și `@Module({...})` sunt **decoratori**: funcții scrise cu `@` deasupra unei clase sau a unei metode, care îi atașează informații. Decoratorul nu schimbă ce face metoda `getStatus()`; el îi spune lui NestJS „această metodă răspunde la `GET` pe adresa controlerului”. NestJS citește aceste informații la pornire și construiește tabela rutelor.

> [!NOTE]
> **Observație: clase și `export`**
> O **clasă** (`class StatusController { ... }`) este un șablon pentru obiecte: descrie ce date și ce metode au. NestJS creează singur obiectul controlerului (`new StatusController()`) și îl folosește la fiecare cerere. Cuvântul `export` face clasa vizibilă în alte fișiere, care o pot aduce cu `import { StatusController } from './status.controller.js'`. Extensia `.js` din import este cerută de modulele ES din Node.js, chiar dacă fișierul sursă este `.ts`.

### Rezultat

La pornire, NestJS afișează rutele găsite:

```text
LOG [RoutesResolver] StatusController {/api/stare}: +9ms
LOG [RouterExplorer] Mapped {/api/stare, GET} route +3ms
```

## 1.3 Forma răspunsului: o interfață TypeScript

### Teorie

Răspunsul rutei este un obiect cu trei câmpuri. Ca să nu greșim numele sau tipul unui câmp, descriem forma obiectului cu o **interfață** TypeScript și o folosim ca tip al rezultatului metodei.

### În proiect

`src/status/server-status.ts`:

```ts
// Forma raspunsului rutei GET /api/stare.
export interface ServerStatus {
  aplicatie: string;
  versiune: string;
  ora: string; // momentul raspunsului, in format ISO 8601
}
```

Metoda `getStatus(): ServerStatus` promite că întoarce un astfel de obiect. Dacă scriem `aplicatia` în loc de `aplicatie` sau uităm `ora`, editorul subliniază greșeala.

> [!NOTE]
> **Observație: `interface` și tipurile de bază**
> O **interfață** descrie forma unui obiect: ce câmpuri are și de ce tip este fiecare. Tipurile de bază din TypeScript sunt `string` (text), `number` (orice număr, întreg sau zecimal), `boolean` (`true`/`false`), plus `null` și `undefined` (lipsa unei valori). Interfața există doar la compilare: în JavaScript-ul generat dispare. Pentru că nu produce cod, o importăm cu `import type`.

### Rezultat

```text
PS> curl.exe -i http://localhost:3000/api/stare
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 76

{"aplicatie":"eStudent","versiune":"0.1.0","ora":"2026-12-10T21:22:08.957Z"}
```

`ora` este în format **ISO 8601**, în UTC (litera `Z` de la sfârșit): 21:22 UTC înseamnă 23:22 ora României (UTC+2 iarna). Formatul este ușor de citit de orice program; afișarea în ora locală este treaba interfeței.

## 1.4 Pornirea serverului: `main.ts`

### Teorie

`main.ts` este primul fișier executat. Funcția `bootstrap` („pornirea”) creează aplicația din modulul rădăcină și o pune să asculte pe un **port**: un număr care identifică programul pe calculator. Serverul nostru ascultă pe portul 3000.

### În proiect

`src/main.ts`:

```ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';

// Punctul de pornire al serverului.
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Serverul eStudent asculta pe http://localhost:${port}/api`);
}
await bootstrap();
```

Setările comune le-am pus într-o funcție separată, `src/configure-app.ts`, pentru că o vor folosi și testele (1.7):

```ts
export function configureApp(app: INestApplication): void {
  // toate rutele API-ului incep cu /api (le deosebim de paginile interfetei web)
  app.setGlobalPrefix('api');
}
```

- `process.env.PORT ?? 3000`: portul din variabila de mediu `PORT`, iar dacă lipsește, 3000;
- textul dintre `` ` `` (backtick) este un **șablon de text** (*template literal*): `${port}` se înlocuiește cu valoarea variabilei.

> [!NOTE]
> **Observație: `async` și `await`**
> Pornirea serverului durează (se încarcă modulele, se deschide portul). O funcție `async` poate aștepta, cu `await`, terminarea unei operații lungi fără să blocheze programul. Detaliile le vedem în capitolul 2, când așteptăm răspunsul bazei de date.

### Rezultat

```text
Serverul eStudent asculta pe http://localhost:3000/api
```

O adresă care nu există primește automat `404`:

```text
PS> curl.exe http://localhost:3000/api/nu-exista
{"message":"Cannot GET /api/nu-exista","error":"Not Found","statusCode":404}
```

> [!WARNING]
> **`EADDRINUSE: address already in use :::3000`** înseamnă că portul 3000 este ocupat, de obicei de un server pornit mai devreme, în altă fereastră. Opriți-l (Ctrl+C în fereastra lui) sau porniți pe alt port: `$env:PORT=3001; npm run start:dev`. Dacă schimbați portul, schimbați-l și în `web/vite.config.ts` (1.6).

## 1.5 Proiectul Vite + React

### Teorie

**React** este o bibliotecă pentru interfețe: pagina este construită din **componente**, adică funcții care întorc ce trebuie afișat. **Vite** este instrumentul care pregătește codul pentru browser:

- în dezvoltare (`npm run dev`), Vite pornește un server local care transformă TypeScript și JSX în JavaScript la cerere, foarte repede, și actualizează pagina imediat ce salvăm un fișier (**HMR**, *Hot Module Replacement*);
- pentru producție (`npm run build`), Vite adună tot codul în câteva fișiere mici, în `dist/` (capitolul 13).

### În proiect

Din folderul proiectului (nu din `api/`):

```powershell
npm create vite@9 web -- --template react-ts --no-interactive
cd web
npm install
```

`--template react-ts` alege șablonul React cu TypeScript. Din șablon scoatem exemplul (`src/App.css`, `src/assets/`, `public/icons.svg`, `README.md`) și înlocuim `src/index.css` cu stilurile noastre.

| Fișier | Rolul |
|---|---|
| `index.html` | singura pagină HTML; conține `<div id="root">`, în care React desenează aplicația |
| `src/main.tsx` | punctul de pornire: desenează componenta `App` în `root` |
| `src/App.tsx` | componenta principală |
| `src/index.css` | stilurile (culorile sunt variabile CSS, de exemplu `--albastru`) |
| `vite.config.ts` | setările Vite (proxy-ul, testele) |

`src/main.tsx`:

```tsx
// Punctul de pornire al interfetei: componenta App este desenata in <div id="root">
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

### Rezultat

```text
PS> npm run dev
  VITE v8.4.2  ready in 400 ms

  ➜  Local:   http://localhost:5173/
```

## 1.6 Componente, JSX și props

### Teorie

O **componentă** React este o funcție al cărei nume începe cu literă mare și care întoarce **JSX**: o sintaxă asemănătoare cu HTML, scrisă direct în TypeScript. Două diferențe față de HTML: atributul `class` se scrie `className`, iar între acolade `{ }` putem pune orice expresie TypeScript (o variabilă, un calcul, o condiție).

Componentele primesc date de la componenta părinte prin **props** (proprietăți), la fel cum un element HTML primește atribute: `<Card title="Studenți" />`. O componentă poate fi refolosită de oricâte ori, cu props diferite.

### În proiect

`src/components/Card.tsx` afișează o secțiune a aplicației:

```tsx
interface CardProps {
  title: string
  description: string
  available?: boolean // optional: lipsa inseamna false
}

// Un card de pe pagina de start: o sectiune a aplicatiei
export function Card({ title, description, available = false }: CardProps) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <p>{description}</p>
      {/* eticheta apare doar pentru sectiunile care nu exista inca */}
      {!available && <span className="eticheta">în curând</span>}
    </section>
  )
}
```

- `{title}` afișează valoarea prop-ului;
- `{!available && <span>...</span>}` este **afișarea condiționată**: dacă `available` este fals, apare eticheta, altfel nimic.

`src/components/Header.tsx` este antetul, cu un prop `subtitle`. `src/App.tsx` compune pagina din aceste piese:

```tsx
function App() {
  return (
    <>
      <Header subtitle="Gestiunea studenților și a notelor" />
      <main>
        <h1>Bine ați venit!</h1>
        <p className="descriere">
          eStudent păstrează studenții, grupele, disciplinele și notele facultății.
        </p>
        <div className="carduri">
          <Card title="Structura facultății" description="Domenii, specializări și grupe." />
          <Card title="Studenți" description="Lista studenților, căutare, fișa fiecărui student." />
          <Card title="Catalog" description="Introducerea notelor pe grupe și discipline." />
          <Card title="Rapoarte" description="Medii, promovabilitate, grafice." />
        </div>
        <p className="subsol">
          Verificați serverul: <a href="/api/stare">/api/stare</a>
        </p>
      </main>
    </>
  )
}
```

`<> ... </>` este un **fragment**: o componentă trebuie să întoarcă un singur element, iar fragmentul le grupează pe mai multe fără să adauge un element în pagină.

> [!NOTE]
> **Observație: proprietăți opționale și destructurare**
> În `CardProps`, semnul `?` din `available?: boolean` face proprietatea **opțională**: `<Card title=".." description=".." />` este corect și fără ea. În antetul funcției, `{ title, description, available = false }` este o **destructurare**: scoatem câmpurile obiectului `props` în variabile separate, iar `= false` dă o valoare implicită când prop-ul lipsește.

### Rezultat

![Pagina de start eStudent](img/01-pagina-start.png)

## 1.7 Legătura dintre interfață și server: proxy-ul Vite

### Teorie

Interfața rulează pe `http://localhost:5173` (Vite), iar serverul pe `http://localhost:3000` (NestJS). Pentru browser sunt două **origini** diferite (portul face parte din origine). Din motive de securitate, browserul nu lasă o pagină să citească răspunsurile altei origini decât dacă serverul permite explicit (mecanismul **CORS**, *Cross-Origin Resource Sharing*).

În dezvoltare evităm problema cu un **proxy**: browserul cere totul de la Vite (o singură origine), iar Vite trimite mai departe, către NestJS, cererile care încep cu `/api`.

```text
browser ──GET /api/stare──► Vite :5173 ──proxy──► NestJS :3000
browser ◄────── JSON ────── Vite :5173 ◄───────── NestJS :3000
```

### În proiect

`web/vite.config.ts`:

```ts
// In dezvoltare, Vite redirectioneaza cererile /api catre serverul NestJS (proxy).
// Astfel browserul vede o singura adresa (http://localhost:5173) si nu apar probleme de CORS.
const API = process.env.API_PROXY ?? 'http://localhost:3000'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': API,
    },
  },
  // testele componentelor ruleaza intr-un browser simulat (jsdom)
  test: {
    environment: 'jsdom',
  },
})
```

### Rezultat

Cu ambele servere pornite, legătura „Verificați serverul” de pe pagina de start deschide `http://localhost:5173/api/stare`, iar răspunsul vine de la NestJS, prin Vite:

![Răspunsul rutei /api/stare, prin proxy-ul Vite](img/01-api-stare.png)

## 1.8 Testele serverului și ale interfeței

### Teorie

Folosim **Vitest**, un program de testare rapid, în ambele proiecte. Un test are forma:

```ts
it('ce verificam', () => {
  expect(valoareaObtinuta).toBe(valoareaAsteptata);
});
```

Pe server avem două feluri de teste:

- **teste unitare** (`*.spec.ts`, lângă cod): verifică o singură clasă, fără server HTTP;
- **teste e2e** (*end-to-end*, `test/*.e2e-spec.ts`): pornesc toată aplicația și trimit cereri HTTP reale, cu biblioteca **Supertest**.

În interfață, **Testing Library** desenează componentele într-un browser simulat (**jsdom**) și le caută ca un utilizator: după text, după rol (titlu, legătură, buton).

### În proiect

Testul e2e `api/test/status.e2e-spec.ts` (fragment):

```ts
it('raspunde 200 cu JSON', async () => {
  const r = await request(app.getHttpServer()).get('/api/stare').expect(200);
  expect(r.headers['content-type']).toMatch(/application\/json/);
  expect(r.body).toMatchObject({ aplicatie: 'eStudent', versiune: '0.1.0' });
});
```

Testul interfeței `web/test/app.test.tsx` (fragment):

```tsx
it('afiseaza antetul si cele patru carduri', () => {
  render(<App />)
  expect(screen.getByText('eStudent')).toBeTruthy()
  expect(screen.getByRole('heading', { level: 1, name: 'Bine ați venit!' })).toBeTruthy()
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4)
})
```

Pentru teste, în `web/` am instalat:

```powershell
npm install -D vitest@4 jsdom@29 @testing-library/react@16 @testing-library/dom@10
```

Scriptul `npm test` din fiecare proiect verifică întâi tipurile (`tsc`), apoi rulează testele.

### Rezultat

```text
PS> cd api; npm test
 Test Files  1 passed (1)
      Tests  1 passed (1)
 Test Files  1 passed (1)
      Tests  2 passed (2)

PS> cd ..\web; npm test
 Test Files  1 passed (1)
      Tests  3 passed (3)
```

## Testează

Baza de date nu este necesară în acest capitol. În două ferestre PowerShell, din folderul proiectului:

```powershell
cd api
npm install
npm run start:dev
```

```powershell
cd web
npm install
npm run dev
```

Deschideți `http://localhost:5173` (pagina de start) și `http://localhost:5173/api/stare` (răspunsul serverului). Toate testele, din folderul proiectului (Docker pornit):

```powershell
node tests/ruleaza.mjs
```

```text
Aplicatia api/:
  [OK]   npm test
         Test Files  1 passed (1)
         Tests  1 passed (1)
         Test Files  1 passed (1)
         Tests  2 passed (2)
Aplicatia web/:
  [OK]   npm test
         Test Files  1 passed (1)
         Tests  3 passed (3)
TOATE TESTELE AU TRECUT.
```

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `Cannot find module './status.controller'` | lipsește extensia `.js` din `import` (cerută de modulele ES) |
| ruta dă 404, deși controlerul există | modulul nu este în `imports` din `AppModule`, sau controlerul nu este în `controllers` din modulul lui |
| pagina este albă, iar în consola browserului (F12) apare o eroare | o componentă întoarce două elemente fără fragment `<>...</>`, sau numele componentei începe cu literă mică |
| `/api/stare` în browser (port 5173) dă eroarea `ECONNREFUSED` în fereastra Vite | serverul NestJS nu este pornit (proxy-ul nu are unde să trimită cererea) |
| `class` în loc de `className` | React afișează un avertisment în consolă, iar stilul nu se aplică |

## Lucrează singur

Pornind de la `etapa-01`:

1. Adăugați în răspunsul `/api/stare` câmpul `mediu` cu valoarea `process.env.NODE_ENV ?? 'dezvoltare'` și completați interfața `ServerStatus`.
2. Pregătiți capitolul 2: adăugați ruta `GET /api/domenii`, care întoarce lista domeniilor din baza de date, și afișați-o pe pagina de start. Verificați cu testele din `etapa-02`.

## Întrebări de verificare

1. Ce rol au modulul, controlerul și decoratorul `@Get()` în NestJS?
2. De ce adresa rutei este `/api/stare` și nu doar `/stare`?
3. Ce este un prop și cum se transmite unei componente?
4. De ce folosim proxy-ul Vite în loc să cerem datele direct de la `http://localhost:3000`?
5. Ce diferență este între un test unitar și un test e2e?

<details>
<summary>Răspunsuri</summary>

1. Modulul grupează piesele unei funcționalități; controlerul primește cererile pentru o adresă; `@Get()` marchează metoda care răspunde la cererile `GET` pe acea adresă.
2. `main.ts` (prin `configureApp`) setează prefixul global `api`, adăugat în fața tuturor rutelor. Așa deosebim cererile către server de paginile interfeței.
3. Un prop este o valoare transmisă de componenta părinte, ca un atribut: `<Card title="Catalog" />`. Componenta o primește ca parametru (`{ title }`).
4. Pentru browser, porturile diferite înseamnă origini diferite, iar CORS ar bloca citirea răspunsului. Prin proxy, browserul vorbește cu o singură origine.
5. Testul unitar verifică o singură piesă (o clasă) direct, fără server HTTP; testul e2e pornește toată aplicația și o folosește prin cereri HTTP reale, ca un client.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-00 etapa-01 --stat
```

Apar folderele `api/` (serverul NestJS) și `web/` (interfața), testul de structură `tests/structura/01_primul-server.test.mjs`, lecția și capturile. Scriptul `tests/ruleaza.mjs` găsește acum cele două proiecte și rulează `npm test` în fiecare.
