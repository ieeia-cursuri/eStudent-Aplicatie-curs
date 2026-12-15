# 1. Primul server și prima pagină

## Obiectivul etapei

Creăm cele două programe ale aplicației: serverul **NestJS** (folderul `api/`) și interfața **React** cu **Vite** (folderul `web/`), apoi le legăm într-un **monorepo**, cu un al treilea proiect, `shared/`, pentru tipurile comune. La final, serverul răspunde la adresa `/api/stare`, iar browserul afișează pagina de start eStudent. Învățăm, în paralel, cum este organizat un server NestJS (module, controlere, rute) și cum este construită o pagină React (componente, JSX, props).

## Ce trebuie să știi dinainte

- [Etapa 0](00-introducere.md): Node.js, Docker și Git instalate; arhitectura aplicației (browser → server → bază de date).
- Baza de date nu este folosită încă; o conectăm în capitolul 2.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - creezi proiectul NestJS cu generatorul oficial și înțelegi fișierele lui;
> - scrii primul controler, cu ruta `GET /api/stare`;
> - compari serverul NestJS cu aceeași rută scrisă în Node.js pur (`node:http`);
> - creezi proiectul React cu Vite și scrii primele componente (`Header`, `Card`);
> - legi cele două proiecte prin *proxy*-ul Vite;
> - le pui într-un monorepo (*npm workspaces*), cu un singur `npm install`, și scrii o singură dată, în `shared/`, tipul răspunsului `/api/stare`;
> - oprești serverul și pagina la o linie aleasă (breakpoint), cu depanatorul din VS Code.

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
- `AGENTS.md`, `CLAUDE.md`, `.agents/`, `.claude/` sunt instrucțiuni pentru asistenții AI de programare;
- testele exemplului (folderul `test/`, fișierele `*.spec.ts`), configurarea lor (`vitest.config.ts`, `vitest.config.e2e.ts`) și uneltele de testare (Vitest, Supertest, `@nestjs/testing`): testarea automată are capitolul ei, 14.

```powershell
npm uninstall @nestjs/observe @nestjs/mau @nestjs/testing @types/supertest @vitest/coverage-v8 supertest vite vitest
Remove-Item AGENTS.md, CLAUDE.md, README.md, vitest.config.ts, vitest.config.e2e.ts
Remove-Item -Recurse .agents, .claude, test
```

Apoi scoatem din `src/app.module.ts` importul `createObserveModule` și blocul `ObserveModule.forRoot(...)`, iar din `src/main.ts` opțiunea `instrument: ObserveInstrument`. Din `package.json` scoatem scriptul `"deploy"` și scripturile `test`, `test:*`; scripturile `lint` și `format` rămân doar cu `src/`. În `tsconfig.json`, `"types"` rămâne `["node"]` (fără `vitest/globals`), iar în `tsconfig.build.json`, `"exclude"` rămâne `["node_modules", "dist"]`. `.gitignore` din rădăcina proiectului exclude oricum fișierele asistenților.

Fișierele importante ale proiectului:

| Fișier | Rolul |
|---|---|
| `package.json` | numele proiectului, pachetele (dependențele) și scripturile `npm run ...` |
| `tsconfig.json` | setările compilatorului TypeScript |
| `nest-cli.json` | setările Nest CLI |
| `src/main.ts` | punctul de pornire: creează aplicația și pornește serverul HTTP |
| `src/app.module.ts` | modulul rădăcină |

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

Generatorul creează `src/status/status.module.ts`, `src/status/status.controller.ts` (plus un test, `status.controller.spec.ts`, pe care îl ștergem) și adaugă `StatusModule` în `imports` din `AppModule`. Numele folderului și al claselor sunt în engleză (regula proiectului pentru identificatori), dar adresa rutei este în română.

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

Metoda `getStatus(): ServerStatus` promite că întoarce un astfel de obiect. Dacă scriem `aplicatia` în loc de `aplicatie` sau uităm `ora`, editorul subliniază greșeala. În secțiunea 1.9 mutăm interfața în `shared/`, ca s-o folosească și pagina.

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

Setările comune le-am pus într-o funcție separată, `src/configure-app.ts`, pentru că în capitolul 14 o vor folosi și testele:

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
> **`EADDRINUSE: address already in use :::3000`** înseamnă că portul 3000 este ocupat, de obicei de un server pornit mai devreme, în altă fereastră. Opriți-l (Ctrl+C în fereastra lui) sau porniți pe alt port: `$env:PORT=3001; npm run start:dev`. Dacă schimbați portul, schimbați-l și în `web/vite.config.ts` (1.8).

## 1.5 Comparație: același server în Node.js pur

> [!TIP]
> Fișierul exemplului, `docs/exemple/server-node-pur.mjs`, nu face parte din aplicație: este doar o comparație, rulată separat, cu `node`.

### Teorie

NestJS nu este singurul mod de a face un server web. **Node.js** are deja, fără niciun pachet instalat, modulul **`node:http`**: `createServer(functie)` deschide un port și apelează funcția noastră pentru **fiecare** cerere, cu două obiecte:

- `req` (*request*, cererea): metoda (`GET`, `POST` ...), adresa, antetele;
- `res` (*response*, răspunsul): în el scriem codul de stare, antetele și conținutul.

Atât oferă Node.js. Restul îl scriem noi: alegerea rutei după metodă și adresă, transformarea obiectului în JSON, antetul `Content-Type`, răspunsul `404`, tratarea erorilor. Un framework ca NestJS face aceste lucruri pentru noi și ne dă o structură (module, controlere). Dedesubt, NestJS folosește tot `node:http`, prin biblioteca **Express** (de aceea apare antetul `X-Powered-By: Express` în 1.3).

### În proiect

`docs/exemple/server-node-pur.mjs` (un fișier JavaScript, `.mjs` = modul ES, rulat direct de Node.js, fără compilare și fără `npm install`):

```js
import { createServer } from 'node:http';

// alt port decat serverul NestJS (3000), ca sa mearga amandoua deodata
const port = Number(process.env.PORT ?? 3001);

// trimite un obiect ca JSON: antetele si transformarea le scriem noi
function sendJson(res, statusCode, body) {
  const text = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
  });
  res.end(text);
}

// o singura functie primeste TOATE cererile; rutele le alegem cu if
const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
  console.log(`${req.method} ${url.pathname}`);

  if (req.method === 'GET' && url.pathname === '/api/stare') {
    sendJson(res, 200, { aplicatie: 'eStudent', versiune: '0.1.0', ora: new Date().toISOString() });
    return;
  }

  // orice alta adresa: 404, cu acelasi raspuns ca NestJS
  sendJson(res, 404, { message: `Cannot ${req.method} ${url.pathname}`, error: 'Not Found', statusCode: 404 });
});

server.listen(port, () => {
  console.log(`Serverul Node.js pur asculta pe http://localhost:${port}/api/stare`);
});
```

Pornirea, din folderul proiectului (serverul NestJS poate rula în același timp, pe 3000):

```powershell
node docs/exemple/server-node-pur.mjs
```

Aceeași rută, în cele două variante:

| | Node.js pur (`node:http`) | NestJS (`api/`) |
|---|---|---|
| alegerea rutei | `if (req.method === 'GET' && url.pathname === '/api/stare')` | `@Controller('stare')` + `@Get()` + prefixul `api` |
| răspunsul JSON | `JSON.stringify`, `Content-Type`, `Content-Length`, scrise de noi | metoda întoarce un obiect; NestJS face restul |
| adresă inexistentă | ramura de la sfârșit, scrisă de noi | `404` automat |
| organizarea codului | o funcție pentru toate cererile; o aplicație mare devine un șir lung de `if` | module și controlere, câte unul pe subiect |
| o eroare neprinsă într-o rută | procesul Node.js se oprește: serverul cade pentru toți | răspuns `500 Internal server error`, serverul merge mai departe |
| tipurile | JavaScript, fără verificarea tipurilor | TypeScript (`ServerStatus`, 1.3) |
| pachete instalate | niciunul | `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express` ... |
| testele | le organizăm singuri | `@nestjs/testing` (capitolul 14) |

Pentru o rută, varianta pură e mai scurtă și nu cere nimic instalat. Aplicația eStudent va avea însă zeci de rute, validarea datelor (capitolul 5), erorile bazei de date (capitolul 6) și autentificarea (capitolul 9). Fără un framework, toate acestea s-ar scrie de mână în aceeași funcție.

### Rezultat

```text
PS> curl.exe -i http://localhost:3001/api/stare
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 76
Date: Tue, 15 Dec 2026 12:41:23 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"aplicatie":"eStudent","versiune":"0.1.0","ora":"2026-12-15T12:41:23.302Z"}

PS> curl.exe http://localhost:3001/api/nu-exista
{"message":"Cannot GET /api/nu-exista","error":"Not Found","statusCode":404}

PS> curl.exe -X POST http://localhost:3001/api/stare
{"message":"Cannot POST /api/stare","error":"Not Found","statusCode":404}
```

Conținutul răspunsului este identic cu cel al serverului NestJS (1.3, 1.4), dar lipsește `X-Powered-By: Express`: aici nu există Express. Fereastra serverului afișează fiecare cerere:

```text
Serverul Node.js pur asculta pe http://localhost:3001/api/stare
GET /api/stare
GET /api/nu-exista
POST /api/stare
```

Diferența la erori, verificată cu o rută care aruncă o excepție (`JSON.parse('{gresit')`): `curl` nu primește niciun răspuns, iar serverul Node.js pur se oprește cu `SyntaxError: Expected property name or '}' in JSON at position 1`. NestJS prinde aceeași eroare și răspunde `{"statusCode":500,"message":"Internal server error"}` (o întâlnim în capitolul 5).

> [!NOTE]
> **Observație: funcții primite ca parametru (*callback*)**
> `createServer((req, res) => { ... })` primește o **funcție** ca parametru, scrisă ca *arrow function* (`(parametri) => { corp }`). Node.js nu o apelează imediat, ci de fiecare dată când sosește o cerere. O astfel de funcție se numește *callback* („apel înapoi”). La fel, `server.listen(port, () => {...})` apelează funcția a doua după ce portul este deschis.

## 1.6 Proiectul Vite + React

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
| `vite.config.ts` | setările Vite (proxy-ul) |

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

## 1.7 Componente, JSX și props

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

Rândul „Verificați serverul” din subsol este provizoriu: în secțiunea 1.9 îl înlocuim cu răspunsul serverului (componenta `ServerStatusInfo`), care se vede deja în captura de mai jos.

`<> ... </>` este un **fragment**: o componentă trebuie să întoarcă un singur element, iar fragmentul le grupează pe mai multe fără să adauge un element în pagină.

> [!NOTE]
> **Observație: proprietăți opționale și destructurare**
> În `CardProps`, semnul `?` din `available?: boolean` face proprietatea **opțională**: `<Card title=".." description=".." />` este corect și fără ea. În antetul funcției, `{ title, description, available = false }` este o **destructurare**: scoatem câmpurile obiectului `props` în variabile separate, iar `= false` dă o valoare implicită când prop-ul lipsește.

### Rezultat

![Pagina de start eStudent](img/01-pagina-start.png)

## 1.8 Legătura dintre interfață și server: proxy-ul Vite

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
})
```

### Rezultat

Cu ambele servere pornite, legătura `/api/stare` din subsolul paginii de start deschide `http://localhost:5173/api/stare`, iar răspunsul vine de la NestJS, prin Vite:

![Răspunsul rutei /api/stare, prin proxy-ul Vite](img/01-api-stare.png)

## 1.9 Monorepo-ul: un singur `npm install` și tipurile comune

### Teorie

Până aici avem două proiecte npm separate, `api/` și `web/`, fiecare cu `package.json`, `package-lock.json` și folderul `node_modules/` al lui. Apar două probleme:

- pachetele se instalează de două ori: două comenzi `npm install`, două foldere `node_modules`, iar pachetele folosite de ambele (de exemplu `oxlint`, `@types/node`) se descarcă de două ori;
- forma datelor schimbate între server și interfață se scrie de două ori. Interfața `ServerStatus` din 1.3 este în `api/`; ca s-o folosească și pagina, ar trebui copiată în `web/`. Dacă o schimbăm pe server și uităm copia, compilatorul nu observă nimic, iar greșeala apare abia în browser.

Un **monorepo** este un singur repository cu mai multe proiecte, lucrate împreună. npm are pentru asta **workspaces** („spații de lucru”): `package.json` din rădăcină enumeră proiectele, iar `npm install`, rulat o singură dată, din rădăcină, instalează pachetele tuturor într-un singur `node_modules/` și scrie un singur `package-lock.json`. Pachetele comune ajung o singură dată, în `node_modules/` din rădăcină (*hoisting*, „ridicarea” lor acolo); în `web/node_modules/` rămâne doar ce nu se potrivește cu restul (de exemplu TypeScript 7, pentru că serverul folosește TypeScript 6).

Proiectele se pot folosi unul pe altul ca pe pachete obișnuite: în `node_modules/`, npm pune o **legătură** (*symlink*) spre folderul fiecărui proiect. Al treilea proiect, `shared/` (pachetul `@estudent/shared`), conține tipurile comune: **contractul** dintre server și interfață, adică ce trimite serverul și ce așteaptă pagina.

```text
eStudent-Aplicatie-curs/
├── package.json          "workspaces": ["api", "web", "shared"]
├── package-lock.json     unul singur, pentru toate proiectele
├── node_modules/         pachetele tuturor, plus legăturile spre api/, web/, shared/
├── baza-si-teste/        scripturile bazei de date (sql/); în capitolul 14, testele
├── api/                  serverul NestJS         ─┐  import type { ServerStatus }
├── web/                  interfața React + Vite  ─┤    from '@estudent/shared'
└── shared/               tipurile comune         ◄┘
    ├── package.json      "name": "@estudent/shared"
    └── src/
        ├── index.ts      ce oferă pachetul
        └── status.ts     interface ServerStatus
```

În rădăcină nu stau decât proiectele și fișierele care pornesc aplicația (`package.json`, `docker-compose.yml`, `.env.example`, `.vscode/` pentru depanare, `README.md`). Scripturile bazei de date sunt în `baza-si-teste/sql/` din etapa 0; în capitolul 14 se adaugă, tot acolo, testele automate. Lecțiile și documentul Word nu sunt printre aceste fișiere: sunt pe ramura `curs` a repository-ului, din care se generează `main` și tag-urile (lecția 0, secțiunea 0.4).

Regula lui `shared/`: conține **doar tipuri** (`interface`, `type`), fără funcții, clase, `enum` sau constante. Tipurile dispar la compilare, deci `shared/` nu are nevoie de un pas de compilare (*build*) și nu ajunge în codul care rulează, nici pe server, nici în browser. Nu folosim unelte specializate pentru monorepo (Nx, Turborepo): workspaces sunt incluse în npm și ajung pentru trei proiecte.

### În proiect

`package.json` din rădăcina proiectului:

```json
{
  "name": "estudent",
  "private": true,
  "description": "Aplicatia web eStudent: serverul (api), interfata (web) si tipurile comune (shared)",
  "workspaces": ["api", "web", "shared"]
}
```

`"private": true` spune că rădăcina nu este un pachet de publicat (npm o cere pentru workspaces).

`shared/package.json`:

```json
{
  "name": "@estudent/shared",
  "version": "0.1.0",
  "description": "Tipurile comune serverului (api) si interfetei (web): doar tipuri, fara cod de rulat",
  "private": true,
  "type": "module",
  "exports": {
    ".": {
      "types": "./src/index.ts"
    }
  }
}
```

`exports` spune unde găsește TypeScript tipurile pachetului (condiția `types`): direct în fișierul `.ts`, fără compilare. Lipsește intenționat o intrare pentru cod (`default`): pachetul nu are cod de rulat.

Interfața din 1.3 se mută în `shared/src/status.ts`, iar `shared/src/index.ts` le adună pe toate:

```ts
// Raspunsul rutei GET /api/stare (capitolul 1).
export interface ServerStatus {
  aplicatie: string;
  versiune: string;
  ora: string; // momentul raspunsului, in format ISO 8601 (JSON nu are un tip pentru date calendaristice)
}
```

```ts
// Tipurile comune serverului (api/) si interfetei (web/): forma datelor trimise intre ele.
// Aici stau DOAR tipuri (interface, type): fara functii, clase, enum sau constante.
// Se importa numai cu `import type`, deci dispar la compilare si nu ajung in codul rulat.
export type * from './status.js';
```

Din folderul proiectului, ștergem instalările separate și fișierul vechi al interfeței, apoi instalăm totul o dată, din rădăcină:

```powershell
Remove-Item -Recurse -Force api\node_modules, web\node_modules
Remove-Item api\package-lock.json, web\package-lock.json, api\src\status\server-status.ts
npm install @estudent/shared -D -w api -w web
```

- `-w api -w web` (*workspace*): comanda privește proiectele `api` și `web`. Fiecare primește în `package.json` rândul `"@estudent/shared": "^0.1.0"`;
- `-D` pune pachetul la `devDependencies`: tipurile sunt necesare doar la compilare, nu și când programul rulează;
- fiind prima instalare din rădăcină, aceeași comandă instalează și toate celelalte pachete ale lui `api` și `web`.

Serverul ia tipul din pachetul comun. În `api/src/status/status.controller.ts` se schimbă doar importul:

```ts
import type { ServerStatus } from '@estudent/shared';
```

Interfața îl folosește și ea. `web/src/main.tsx` întreabă serverul înainte de prima afișare și dă răspunsul componentei `App`, ca prop:

```tsx
import type { ServerStatus } from '@estudent/shared'

// Inainte de prima afisare intrebam serverul cum se simte (GET /api/stare, prin proxy-ul Vite).
// Daca serverul nu raspunde, status ramane null, iar pagina spune asta.
const status = await fetch('/api/stare')
  .then((r) => (r.ok ? (r.json() as Promise<ServerStatus>) : null))
  .catch(() => null)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App status={status} />
  </StrictMode>,
)
```

`App` primește prop-ul (`interface AppProps { status: ServerStatus | null }`) și îl dă mai departe componentei nouă `web/src/components/ServerStatusInfo.tsx`, care înlocuiește rândul „Verificați serverul” din subsolul paginii:

```tsx
import type { ServerStatus } from '@estudent/shared'

interface ServerStatusInfoProps {
  status: ServerStatus | null // null: serverul nu a raspuns
}

// Subsolul paginii de start: ce a raspuns serverul la GET /api/stare.
// Tipul ServerStatus vine din shared/, acelasi pe care il foloseste si serverul.
export function ServerStatusInfo({ status }: ServerStatusInfoProps) {
  if (status === null) {
    return (
      <p className="subsol">
        Serverul nu răspunde. Porniți-l cu <code>npm run start:dev -w api</code>.
      </p>
    )
  }
  // ora vine in format ISO 8601 (UTC); o afisam in ora locala a browserului
  const ora = new Date(status.ora).toLocaleTimeString('ro-RO')
  return (
    <p className="subsol">
      Serverul {status.aplicatie} {status.versiune} a răspuns la ora {ora} (
      <a href="/api/stare">/api/stare</a>).
    </p>
  )
}
```

Cererea de date o facem aici, o singură dată, înainte de prima afișare, pentru că încă nu știm să o facem dintr-o componentă. Capitolul 2 arată cum își cere o componentă singură datele, după afișare (`useEffect`).

> [!NOTE]
> **Observație: `import type`, `as` și un pachet care conține doar tipuri**
> `import type { ServerStatus }` aduce doar un tip, iar compilatorul șterge rândul în JavaScript-ul generat. De aceea `shared/` poate conține doar tipuri: o funcție sau o constantă ar trebui compilată și livrată și serverului, și browserului. Ambele proiecte cer `import type` pentru tipuri: interfața are opțiunea `verbatimModuleSyntax`, serverul are `isolatedModules` și `emitDecoratorMetadata` (vedeți „Greșeli frecvente”). În `r.json() as Promise<ServerStatus>`, cuvântul `as` îi spune compilatorului „ai încredere, datele au această formă”. Nu este o verificare făcută la rulare: tipul comun ne asigură doar că serverul și interfața vorbesc despre aceeași formă.

Comenzile pentru un singur proiect se dau din rădăcină, cu `-w`:

| Înainte (din folderul proiectului) | Acum (din rădăcină) |
|---|---|
| `cd api; npm run start:dev` | `npm run start:dev -w api` |
| `cd web; npm run dev` | `npm run dev -w web` |
| `cd api; npm run verifica` | `npm run verifica -w api` |
| `cd web; npm install <pachet>` | `npm install <pachet> -w web` |

Comenzile vechi, date din `api/` sau din `web/`, merg în continuare (npm găsește singur rădăcina), cu o excepție: `npm install` se dă întotdeauna din rădăcină, altfel apar din nou `node_modules/` și `package-lock.json` separate.

### Rezultat

Instalarea din rădăcină (fără avertismentele `npm warn EBADENGINE`, care apar dacă Node.js este mai vechi decât 24.15 și nu împiedică instalarea):

```text
PS> npm install @estudent/shared -D -w api -w web
added 227 packages, and audited 231 packages in 10s
```

`npm ls` arată legăturile: pachetul `@estudent/shared` este chiar folderul `shared/`, folosit de ambele proiecte:

```text
PS> npm ls @estudent/shared
estudent@ D:\...\eStudent-Aplicatie-curs
+-- @estudent/shared@0.1.0 -> .\shared
+-- api@0.1.0 -> .\api
| `-- @estudent/shared@0.1.0 deduped -> .\shared
`-- web@0.1.0 -> .\web
  `-- @estudent/shared@0.1.0 deduped -> .\shared
```

Tipul nu ajunge în codul rulat: după `npm run build -w api`, în `api/dist/status/status.controller.js` rămâne doar importul din NestJS:

```js
import { Controller, Get } from '@nestjs/common';
let StatusController = class StatusController {
```

Ce câștigăm: dacă redenumim un câmp în `shared/src/status.ts` (de exemplu `versiune` în `versiuneApi`), compilatorul oprește **ambele** proiecte, înainte de rulare:

```text
PS> npm run verifica -w api
src/status/status.controller.ts(12,7): error TS2353: Object literal may only specify known properties, and 'versiune' does not exist in type 'ServerStatus'.

PS> npm run verifica -w web
src/components/ServerStatusInfo.tsx(21,43): error TS2339: Property 'versiune' does not exist on type 'ServerStatus'.
```

Subsolul paginii de start arată acum răspunsul serverului, cu ora în ora locală a browserului (captura din 1.7). Cu serverul oprit, apare „Serverul nu răspunde. Porniți-l cu `npm run start:dev -w api`.”

## 1.10 Depanarea (debug) în VS Code

### Teorie

Un **depanator** (*debugger*) este un program care oprește alt program la o linie aleasă de noi și ne lasă să ne uităm înăuntru: ce valori au variabilele, ce funcție a apelat funcția curentă, ce dă o expresie scrisă de noi. Apoi programul merge mai departe linie cu linie, la comanda noastră. Față de `console.log`, nu modificăm codul și nu repornim serverul ca să vedem altă valoare.

Linia la care vrem oprirea se marchează cu un **punct de oprire** (*breakpoint*). Când execuția ajunge acolo, programul stă pe loc (**pauză**) până îi spunem să continue. Comenzile de mers pas cu pas sunt aceleași în toate depanatoarele:

| Tasta | Comanda | Ce face |
|---|---|---|
| F5 | *Continue* | merge mai departe, până la următorul breakpoint |
| F10 | *Step Over* | execută linia curentă; dacă linia apelează o funcție, nu intră în ea |
| F11 | *Step Into* | intră în funcția apelată pe linia curentă |
| Shift+F11 | *Step Out* | termină funcția curentă și se oprește în cea care a apelat-o |
| Shift+F5 | *Stop* | oprește depanarea |

Un depanator se leagă de program în două feluri:

- **launch** (pornire): depanatorul pornește el însuși programul și este legat de el de la prima linie;
- **attach** (atașare): programul a fost pornit de noi, cu o „ușă” deschisă pentru depanatoare, iar depanatorul se conectează la ea. În Node.js, ușa se deschide cu opțiunea `--inspect` și este portul **9229**.

Programul care rulează nu este exact cel scris de noi. Serverul rulează JavaScript-ul compilat de TypeScript în `api/dist/`, iar browserul rulează codul transformat de Vite (JSX-ul devine apeluri de funcții). Legătura dintre cele două se face prin **hărți ale sursei** (*source maps*): pentru fiecare linie a codului rulat, harta spune din ce fișier și de la ce linie a codului nostru provine. Datorită lor, punem breakpoint-ul în fișierul `.ts` / `.tsx` și vedem tot fișierul nostru, nu codul generat.

### În proiect

VS Code are depanatorul inclus. Configurațiile lui se scriu în fișierul `.vscode/launch.json`, din folderul proiectului:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "name": "API (NestJS) – debug",
            "type": "node",
            "request": "launch",
            "runtimeExecutable": "npm",
            "runtimeArgs": ["run", "start:dev"],
            "cwd": "${workspaceFolder}/api",
            "console": "integratedTerminal",
            "autoAttachChildProcesses": true,
            "skipFiles": ["<node_internals>/**", "**/node_modules/**"]
        },
        {
            "name": "API (NestJS) – atașare la start:debug",
            "type": "node",
            "request": "attach",
            "port": 9229,
            "restart": true,
            "skipFiles": ["<node_internals>/**", "**/node_modules/**"]
        },
        {
            "name": "Web (React) – debug în Chrome",
            "type": "chrome",
            "request": "launch",
            "url": "http://localhost:5173",
            "webRoot": "${workspaceFolder}/web"
        }
    ]
}
```

Fișierul este în repository începând cu această etapă; din folderul `.vscode/`, doar el intră în Git (`.gitignore` ignoră restul, adică setările personale ale fiecăruia).

Configurațiile apar în panoul **Run and Debug** (iconița cu triunghi și gândac din bara din stânga, sau Ctrl+Shift+D), într-o listă derulantă din partea de sus. Alegeți una din listă, apoi apăsați **F5** (sau triunghiul verde de lângă listă).

**1. „API (NestJS) – debug”** (*launch*). VS Code rulează el însuși `npm run start:dev` în folderul `api/` (`cwd`; npm găsește singur rădăcina monorepo-ului), în terminalul din VS Code (`console: integratedTerminal`). `nest start --watch` nu rulează serverul în procesul lui: compilează proiectul, apoi pornește un al doilea proces Node, `dist/main`. De aceea este nevoie de `autoAttachChildProcesses: true`, ca depanatorul să se lege și de procesele pornite de npm. `skipFiles` spune ce cod să sară la F11: codul intern al lui Node (`<node_internals>`) și pachetele din `node_modules`, ca să nu intrați din greșeală în codul NestJS sau Express.

**2. „API (NestJS) – atașare la start:debug”** (*attach*). Serverul îl porniți voi, într-un terminal, cu scriptul pregătit de generatorul NestJS în `api/package.json`:

```powershell
npm run start:debug -w api
```

Scriptul rulează `nest start --debug --watch`, care pornește serverul cu `node --enable-source-maps --inspect dist/main`. Opțiunea `--inspect` deschide portul 9229, iar configurația din VS Code se conectează la el (`port: 9229`). Cu `restart: true`, VS Code se reconectează singur după ce `--watch` repornește serverul, la fiecare fișier salvat. Varianta aceasta este utilă când serverul rulează deja și vreți să vă uitați în el doar din când în când.

Hărțile sursei pentru server le scrie compilatorul TypeScript, pentru că `api/tsconfig.json` are `"sourceMap": true`: lângă `dist/status/status.controller.js` apare `dist/status/status.controller.js.map`.

**Un breakpoint în controler.** Deschideți `api/src/status/status.controller.ts` și dați clic în stânga numărului liniei 10, `return {`. Apare un punct roșu, adică breakpoint-ul. Porniți una dintre cele două configurații ale serverului, apoi deschideți în browser `http://localhost:3000/api/stare` (sau `http://localhost:5173/api/stare`, prin proxy). Browserul așteaptă, iar în VS Code linia 10 se colorează: serverul stă în pauză în mijlocul cererii. În panoul **Run and Debug** vedeți:

- **Variables**: variabilele funcției curente. `getStatus()` nu are variabile locale; apare doar `this`, controlerul `StatusController`;
- **Watch**: expresii scrise de voi, calculate în locul unde s-a oprit programul. Adăugați cu **+** expresia `new Date().getFullYear()`;
- **Call Stack**: șirul de apeluri care a ajuns aici, cu funcția curentă sus. Dedesubt sunt funcțiile NestJS care au primit cererea și au ales controlerul; fiind în `node_modules`, VS Code le afișează estompat (`skipFiles`).

Apăsați F10 de câteva ori ca să mergeți linie cu linie, apoi F5: serverul termină cererea, iar browserul primește răspunsul.

**3. „Web (React) – debug în Chrome”** (*launch*). Configurația deschide o fereastră nouă de Chrome la adresa `url` și leagă depanatorul de ea. Vite nu este pornit de configurație: porniți-l voi întâi (și serverul, dacă pagina are nevoie de date):

```powershell
npm run dev -w web
```

`webRoot` spune unde sunt fișierele interfeței pe disc: adresa `/src/App.tsx` din browser este fișierul `web/src/App.tsx`. În dezvoltare, Vite trimite fiecare fișier cu harta sursei lipită la final (`//# sourceMappingURL=data:application/json;base64,...`), iar harta conține și textul original al fișierului. Puneți un breakpoint în `web/src/components/ServerStatusInfo.tsx`, pe linia 18, `const ora = ...`, apoi reîncărcați pagina în fereastra Chrome deschisă de VS Code: execuția se oprește când React desenează subsolul, iar în **Variables** vedeți prop-ul `status`, cu cele trei câmpuri trimise de server.

> [!TIP]
> Breakpoint-urile din `web/` funcționează doar în fereastra de Chrome deschisă de VS Code. Fereastra Chrome obișnuită nu este legată de depanator. Același lucru îl puteți face și fără VS Code: în Chrome, F12, tabul **Sources**, unde fișierele `.tsx` apar tot datorită hărților sursei.

### Rezultat

Pornirea cu `npm run start:debug -w api`:

```text
> api@0.1.0 start:debug
> nest start --debug --watch

[4:49:28 PM] Found 0 errors. Watching for file changes.

Debugger listening on ws://127.0.0.1:9229/afd2d238-b669-4ba8-a9d8-effa69b23f9b
For help, see: https://nodejs.org/en/docs/inspector
[Nest] 5512  - 12/15/2026, 4:49:29 PM     LOG [NestFactory] Starting Nest application...
...
[Nest] 5512  - 12/15/2026, 4:49:29 PM     LOG [NestApplication] Nest application successfully started +2ms
Serverul eStudent asculta pe http://localhost:3010/api
```

Rândul `Debugger listening on ws://127.0.0.1:9229/...` arată că portul de depanare este deschis. (La această rulare serverul a primit portul 3010, cu `$env:PORT=3010`, ca să nu se încurce cu un alt server pornit pe 3000; voi îl porniți normal, pe 3000.)

Capturile ferestrei VS Code nu sunt încă în lecție. Ca rezultatele să fie totuși reale, un mic script s-a conectat la acest port prin același protocol pe care îl folosește VS Code (*Chrome DevTools Protocol*), a pus breakpoint-ul pe `return {` (linia 13 din `dist/status/status.controller.js`) și a cerut `/api/stare`. Ce a afișat scriptul:

```text
PAUZA, motiv: other breakpoint: [ '2:12:0:status\\.controller\\.js$' ]
   getStatus dist/status/status.controller.js linia 13
   (anonima) node_modules/@nestjs/core/router/router-execution-context.js linia 80
   intercept node_modules/@nestjs/core/interceptors/interceptors-consumer.js linia 11
   (anonima) node_modules/@nestjs/core/router/router-execution-context.js linia 116
   StatusController.getStatus node_modules/@nestjs/core/router/router-proxy.js linia 6
   handleRequest node_modules/router/lib/layer.js linia 169
   next node_modules/router/lib/route.js linia 163
   dispatch node_modules/router/lib/route.js linia 123
this: StatusController
Variabile locale: 
Watch new Date().getFullYear(): 2026
raspuns dupa 22 ms: 200 {"aplicatie":"eStudent","versiune":"0.1.0","ora":"2026-12-15T14:49:41.700Z"}
```

Primul rând spune că programul s-a oprit la breakpoint-ul pus de noi. Urmează stiva de apeluri (în VS Code, panoul **Call Stack**), apoi `this`, lista goală a variabilelor locale și expresia urmărită (panourile **Variables** și **Watch**). Răspunsul a plecat spre client abia după comanda de continuare. Linia 13 din `dist/` provine din linia 10 a fișierului nostru; harta sursei, citită cu Node.js, spune exact asta:

```text
status.controller.ts linia 10
```

VS Code face singur această traducere și vă arată direct linia 10 din fișierul `.ts`.

Același tip de verificare, în Chrome, cu breakpoint-ul pe linia 18 din `ServerStatusInfo.tsx`:

```text
breakpoint pus: br:2:24:0:src/components/ServerStatusInfo\.tsx$
PAUZA, motiv: other
   ServerStatusInfo /src/components/ServerStatusInfo.tsx linia 25  -> ServerStatusInfo.tsx linia 18
   react_stack_bottom_frame /node_modules/.vite/deps/react-dom_client.js linia 14132  -> ../../../../node_modules/react-dom/cjs/react-dom-client.development.js linia 28571
   renderWithHooks /node_modules/.vite/deps/react-dom_client.js linia 4397  -> ../../../../node_modules/react-dom/cjs/react-dom-client.development.js linia 8030
   updateFunctionComponent /node_modules/.vite/deps/react-dom_client.js linia 5768  -> ../../../../node_modules/react-dom/cjs/react-dom-client.development.js linia 10569
   beginWork /node_modules/.vite/deps/react-dom_client.js linia 6384  -> ../../../../node_modules/react-dom/cjs/react-dom-client.development.js linia 12205
   runWithFiberInDEV /node_modules/.vite/deps/react-dom_client.js linia 941  -> ../../../../node_modules/react-dom/cjs/react-dom-client.development.js linia 1045
Watch status.ora: 2026-12-15T14:49:51.325Z
Variabila status = { aplicatie: "eStudent", versiune: "0.1.0", ora: "2026-12-15T14:49:51.325Z" }
dupa continuare, titlul paginii: Bine ați venit!
```

Browserul rulează linia 25 a codului transformat de Vite, iar harta o duce la linia 18 din `ServerStatusInfo.tsx` (după săgeată). Chiar și pachetele pregătite de Vite în `node_modules/.vite/deps/` au hărți spre fișierele originale ale lui React, din `node_modules/` al rădăcinii. Sub `ServerStatusInfo` se văd funcțiile React care au desenat componenta (`renderWithHooks` apelează componentele scrise ca funcții). Variabila `status` are exact forma tipului comun `ServerStatus`.

## Rulează și verifică

Baza de date nu este necesară în acest capitol. Din folderul proiectului, instalați o dată pachetele tuturor proiectelor:

```powershell
npm install
```

Apoi, în două ferestre PowerShell, tot din folderul proiectului:

```powershell
npm run start:dev -w api
```

```powershell
npm run dev -w web
```

Verificați:

- `http://localhost:5173`: pagina de start, cu cele patru carduri și cu răspunsul serverului în subsol (captura din 1.7);
- `http://localhost:5173/api/stare`: răspunsul serverului, adus prin proxy-ul Vite (captura din 1.8);
- `curl.exe -i http://localhost:3000/api/stare`: `200 OK` și JSON-ul cu `aplicatie`, `versiune`, `ora` (rezultatul din 1.3); `curl.exe http://localhost:3000/api/nu-exista`: `404` (rezultatul din 1.4);
- opriți serverul (Ctrl+C în fereastra lui) și reîncărcați pagina de start: subsolul spune „Serverul nu răspunde.” (1.9);
- `npm run verifica -w api` și `npm run verifica -w web` verifică tipurile ambelor proiecte și nu afișează nicio eroare `TS...` (o eroare arată ca în rezultatul din 1.9);
- depanarea: un breakpoint pe linia 10 din `api/src/status/status.controller.ts` oprește serverul la cererea `/api/stare` (1.10).

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `Cannot find module './status.controller'` | lipsește extensia `.js` din `import` (cerută de modulele ES) |
| ruta dă 404, deși controlerul există | modulul nu este în `imports` din `AppModule`, sau controlerul nu este în `controllers` din modulul lui |
| pagina este albă, iar în consola browserului (F12) apare o eroare | o componentă întoarce două elemente fără fragment `<>...</>`, sau numele componentei începe cu literă mică |
| `/api/stare` în browser (port 5173) dă eroarea `ECONNREFUSED` în fereastra Vite | serverul NestJS nu este pornit (proxy-ul nu are unde să trimită cererea) |
| `class` în loc de `className` | React afișează un avertisment în consolă, iar stilul nu se aplică |
| `error TS2307: Cannot find module '@estudent/shared' or its corresponding type declarations.` | `npm install` nu a fost rulat din rădăcină (lipsește legătura `node_modules/@estudent/shared`), sau `shared` lipsește din `workspaces` |
| în interfață: `error TS1484: 'ServerStatus' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.` | tipul comun a fost importat fără `type`: scrieți `import type { ServerStatus } from '@estudent/shared'` |
| pe server: `error TS1272: A type referenced in a decorated signature must be imported with 'import type' or a namespace import when 'isolatedModules' and 'emitDecoratorMetadata' are enabled.` | aceeași cauză, într-o metodă cu decorator (`@Get()`): folosiți `import type` |
| au apărut din nou `api/node_modules/` sau `api/package-lock.json` | `npm install` a fost dat din `api/`, nu din rădăcină. Ștergeți-le și rulați `npm install` din rădăcină |
| la `npm run start:debug` apare `Starting inspector on 127.0.0.1:9229 failed: address already in use` | portul de depanare este ocupat de alt proces Node pornit cu `--inspect` (de obicei un `start:debug` uitat în alt terminal, sau configurația „API (NestJS) – debug” pornită în paralel); serverul pornește, dar fără depanare. Opriți celălalt proces (Ctrl+C în terminalul lui, sau Shift+F5 în VS Code) |
| breakpoint-ul este un cerc gri, gol, nu un punct roșu, iar programul nu se oprește | VS Code nu a putut lega breakpoint-ul de codul care rulează (*unbound breakpoint*): ați pornit altă configurație decât cea a fișierului (un breakpoint din `web/` cu o configurație a serverului), serverul încă se compilează, sau, la interfață, `webRoot` nu arată spre folderul `web` |
| la „Web (React) – debug în Chrome”, fereastra Chrome arată că pagina nu poate fi accesată | Vite nu este pornit: rulați întâi `npm run dev -w web`; configurația doar deschide browserul |
| la „Web (React) – debug în Chrome”, VS Code nu găsește Chrome | Chrome nu este instalat; cu Microsoft Edge, schimbați în `launch.json` `"type": "chrome"` în `"type": "msedge"` |

## Lucrează singur

Pornind de la `etapa-01`:

1. Adăugați în răspunsul `/api/stare` câmpul `mediu` cu valoarea `process.env.NODE_ENV ?? 'dezvoltare'`: completați întâi interfața `ServerStatus` din `shared/src/status.ts` și urmăriți ce erori dă compilatorul în `api/` și în `web/` până terminați. Afișați câmpul în `ServerStatusInfo`.
2. Puneți un breakpoint în `web/src/components/Card.tsx`, porniți configurația „Web (React) – debug în Chrome” și uitați-vă în panoul **Variables** la props-urile primite de fiecare card. Pe pagină sunt patru carduri: de câte ori se oprește programul? Căutați explicația în `web/src/main.tsx`.
3. Pregătiți capitolul 2: adăugați ruta `GET /api/domenii`, care întoarce lista domeniilor din baza de date, și afișați-o pe pagina de start. Verificați pornind aplicația (cu baza pornită, `http://localhost:5173/api/domenii` afișează cele două domenii, iar pagina de start le arată sub carduri) și comparați cu soluția: `git diff etapa-01 etapa-02 -- api/src web/src shared`. Codul etapei următoare folosește Prisma: instalați întâi pachetele și generați clientul, cu pașii din capitolul 2, secțiunea 2.1 (din rădăcină: `npm install @prisma/client@7 @prisma/adapter-pg@7 pg dotenv -w api` și `npm install -D prisma@7 @types/pg -w api`, apoi, din `api/`: `npx prisma init`, `npx prisma db pull` și `npx prisma generate`).

## Întrebări de verificare

1. Ce rol au modulul, controlerul și decoratorul `@Get()` în NestJS?
2. De ce adresa rutei este `/api/stare` și nu doar `/stare`?
3. Ce este un prop și cum se transmite unei componente?
4. De ce folosim proxy-ul Vite în loc să cerem datele direct de la `http://localhost:3000`?
5. De ce `npm install` se dă întotdeauna din rădăcina proiectului, nu din `api/` sau din `web/`?
6. Ce face NestJS în plus față de un server scris doar cu modulul `node:http`?
7. Ce diferență este între configurațiile *launch* și *attach* din `.vscode/launch.json` și de ce VS Code vă arată linia din fișierul `.ts`, deși serverul rulează `dist/main.js`?
8. De ce `shared/` conține doar tipuri și de ce nu are nevoie de un pas de compilare?

<details>
<summary>Răspunsuri</summary>

1. Modulul grupează piesele unei funcționalități; controlerul primește cererile pentru o adresă; `@Get()` marchează metoda care răspunde la cererile `GET` pe acea adresă.
2. `main.ts` (prin `configureApp`) setează prefixul global `api`, adăugat în fața tuturor rutelor. Așa deosebim cererile către server de paginile interfeței.
3. Un prop este o valoare transmisă de componenta părinte, ca un atribut: `<Card title="Catalog" />`. Componenta o primește ca parametru (`{ title }`).
4. Pentru browser, porturile diferite înseamnă origini diferite, iar CORS ar bloca citirea răspunsului. Prin proxy, browserul vorbește cu o singură origine.
5. Rădăcina este monorepo-ul: `package.json` din rădăcină enumeră proiectele (`workspaces`), iar `npm install` dat de acolo instalează pachetele tuturor într-un singur `node_modules/`, scrie un singur `package-lock.json` și pune legăturile spre `api/`, `web/` și `shared/` (de aceea găsesc ambele proiecte pachetul `@estudent/shared`). Dat din `api/` sau din `web/`, ar crea din nou `node_modules/` și `package-lock.json` separate.
6. Cu `node:http`, o singură funcție primește toate cererile, iar noi scriem alegerea rutei (`if` după metodă și adresă), transformarea în JSON, antetele, răspunsul `404` și tratarea erorilor (o eroare neprinsă oprește serverul). NestJS le face pe toate, împarte codul în module și controlere și prinde erorile (`500`); dedesubt folosește tot `node:http`, prin Express.
7. La *launch*, VS Code pornește el însuși programul (aici, `npm run start:dev`); la *attach*, programul este pornit de noi cu `--inspect` (`npm run start:debug`), iar VS Code se conectează la portul 9229. Linia din `.ts` se vede datorită hărții sursei (`dist/...js.map`), scrisă de TypeScript pentru că `tsconfig.json` are `"sourceMap": true`.
8. Tipurile există doar la compilare: `import type` dispare din JavaScript-ul generat, deci nici serverul, nici browserul nu încarcă nimic din `shared/` când rulează. TypeScript (în `api/` și în `web/`) citește direct fișierele `.ts` ale pachetului. O funcție, o clasă sau o constantă ar fi cod de rulat: ar trebui compilată și livrată ambelor proiecte, iar pachetul n-ar mai fi doar un contract.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-00 etapa-01 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 33 files changed, 5175 insertions(+), 3 deletions(-)
```

Pe scurt:

Apar folderele `api/` (serverul NestJS), `web/` (interfața) și `shared/` (tipurile comune), `package.json` și `package-lock.json` din rădăcină (monorepo-ul), și `.vscode/launch.json` (depanarea).
