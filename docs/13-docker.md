# 13. Configurarea și livrarea cu Docker

## Obiectivul etapei

Până acum, aplicația a pornit în trei ferestre: baza de date în Docker, serverul cu `npm run start:dev`, interfața cu `npm run dev`. Așa se lucrează la cod, dar nu așa se instalează o aplicație pe un server. În acest capitol, **toată aplicația pornește cu o singură comandă**, `docker compose up`, construită pentru producție. Pe server învățăm **configurarea verificată la pornire** (`ConfigModule`) și **verificarea stării** (`/api/stare/baza`), pe care o folosește Docker. În interfață învățăm **variabilele de mediu Vite** (`import.meta.env`), **build-ul de producție** și serverul web **nginx**.

## Ce trebuie să știi dinainte

- [Capitolul 0](00-introducere.md): Docker, imagini, containere, `docker compose`.
- [Capitolul 2](02-structura-facultatii.md): fișierul `api/.env` și `DATABASE_URL`; [capitolul 9](09-autentificare.md): `JWT_SECRET`.
- [Capitolul 5](05-formulare.md): decoratorii din `class-validator`.
- [Capitolul 1](01-primul-server-si-prima-pagina.md): proxy-ul lui Vite pentru `/api`.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - citești configurarea serverului cu `ConfigModule` și o verifici la pornire;
> - adaugi ruta `GET /api/stare/baza`, care răspunde `503` când baza de date nu răspunde;
> - folosești o variabilă de mediu Vite, cu tipul ei, și vezi diferența dintre modurile `development` și `production`;
> - construiești interfața pentru producție și o servești cu nginx;
> - scrii imaginile Docker ale serverului și interfeței și le pornești, cu baza de date, din `docker-compose.yml`.

## 13.1 Configurarea verificată la pornire: `ConfigModule`

### Teorie

O aplicație primește **configurarea** din afara codului: adresa bazei de date, cheia secretă, portul. Pe calculatorul nostru le scriem în `api/.env`; într-un container, le dă Docker ca **variabile de mediu**. Codul nu trebuie să știe de unde vin.

Până acum, codul citea direct `process.env.DATABASE_URL`. Asta are trei probleme:

1. o variabilă lipsă sau greșită se descoperă **târziu**, la prima cerere care o folosește, cu o eroare greu de legat de cauză;
2. toate valorile sunt **texte** (`PORT` este `"3000"`, nu `3000`);
3. `process.env.ORICE` are tipul `string | undefined`: compilatorul nu ne ajută.

Pachetul oficial **`@nestjs/config`** rezolvă toate trei. `ConfigModule.forRoot(...)` citește `.env` (dacă există; o variabilă care există deja în mediu are prioritate), trece totul printr-o funcție `validate` și pune rezultatul într-un serviciu, `ConfigService`, care se injectează ca oricare altul. Dacă `validate` aruncă o eroare, **serverul nu pornește**: principiul *fail fast* („cazi repede, cu un mesaj clar”).

### În proiect

Configurarea și regulile ei, în `api/src/config/environment.ts`, scrise cu aceiași decoratori ca DTO-urile:

```ts
export interface AppConfig {
  readonly DATABASE_URL: string;
  readonly JWT_SECRET: string;
  readonly PORT: number;
}

class EnvironmentVariables implements AppConfig {
  @Matches(/^postgres(ql)?:\/\//, { message: 'DATABASE_URL trebuie să înceapă cu postgresql://' })
  @IsString()
  @IsNotEmpty({ message: 'DATABASE_URL lipsește' })
  readonly DATABASE_URL!: string;

  @MinLength(32, { message: 'JWT_SECRET are cel puțin 32 de caractere' })
  @IsString()
  @IsNotEmpty({ message: 'JWT_SECRET lipsește' })
  readonly JWT_SECRET!: string;

  @Max(65535, { message: 'PORT este cel mult 65535' })
  @Min(1, { message: 'PORT este cel puțin 1' })
  @IsInt({ message: 'PORT trebuie să fie un număr întreg' })
  readonly PORT: number = 3000;
}

export function validateEnvironment(raw: Record<string, unknown>): AppConfig {
  const env = plainToInstance(EnvironmentVariables, raw, {
    enableImplicitConversion: true, // "3000" -> 3000, dupa tipul proprietatii (number)
    exposeDefaultValues: true, // PORT = 3000 cand variabila lipseste
  });
  const errors = validateSync(env, { stopAtFirstError: true });
  if (errors.length > 0) {
    const messages = errors.flatMap((e) => Object.values(e.constraints ?? {}));
    throw new Error(`Configurarea serverului nu este validă (vezi .env.example):\n - ${messages.join('\n - ')}`);
  }
  return Object.freeze({ DATABASE_URL: env.DATABASE_URL, JWT_SECRET: env.JWT_SECRET, PORT: env.PORT });
}
```

În `AppModule`, primul modul importat:

```ts
ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
```

Cele trei locuri care citeau `process.env` folosesc acum `ConfigService`:

- `PrismaService` primește `ConfigService` în constructor: `config.get('DATABASE_URL', { infer: true })`;
- `AuthModule` dă cheia lui `JwtModule.registerAsync` cu `inject: [ConfigService]`. Verificarea „cel puțin 32 de caractere” din capitolul 9 s-a mutat în `EnvironmentVariables`;
- `main.ts` citește portul și nu mai importă `dotenv/config`, pentru că `.env` îl citește `ConfigModule`.

> [!NOTE]
> **Observație: `readonly`, `Object.freeze` și `ConfigService<AppConfig, true>`.** `readonly` este o regulă a compilatorului: `config.PORT = 80` dă eroare la compilare, dar codul JavaScript rezultat nu mai știe nimic de ea. `Object.freeze` face obiectul neschimbabil și **la rulare**: o atribuire nu are niciun efect (sau aruncă o eroare, în modul strict). Pentru configurare le folosim pe amândouă. Al doilea parametru generic al lui `ConfigService`, `true`, spune că valorile au fost validate: `get('PORT', { infer: true })` are tipul `number`, luat din `AppConfig`, nu `number | undefined`. O cheie scrisă greșit (`get('PROT', ...)`) este o eroare de compilare.

> [!NOTE]
> **Observație: `import 'reflect-metadata'`.** `enableImplicitConversion` află tipul fiecărei proprietăți (`number`, `string`) din metadatele scrise de compilator (`emitDecoratorMetadata`), citite cu biblioteca `reflect-metadata`. Nest o încarcă la pornire, dar testul unitar al lui `validateEnvironment` rulează fără Nest. De aceea `environment.ts` o importă el însuși, pe prima linie.

### Rezultat

Imaginea Docker a serverului (13.5), pornită cu o configurare greșită:

```text
> docker run --rm -e DATABASE_URL=mysql://x -e JWT_SECRET=scurt -e PORT=abc estudent-app-api
[Nest] 1  - 12/11/2026, 8:17:49 AM     LOG [NestFactory] Starting Nest application...
[Nest] 1  - 12/11/2026, 8:17:49 AM   ERROR [ExceptionHandler] Error: Configurarea serverului nu este validă (vezi .env.example):
 - DATABASE_URL trebuie să înceapă cu postgresql://
 - JWT_SECRET are cel puțin 32 de caractere
 - PORT trebuie să fie un număr întreg
```

Toate problemele apar deodată, iar serverul se oprește înainte să primească vreo cerere. Testul `api/src/config/environment.spec.ts` verifică aceleași cazuri, plus valoarea implicită `PORT = 3000` și `Object.isFrozen(config)`.

## 13.2 Verificarea stării: `/api/stare/baza`

### Teorie

Un server pornit nu este neapărat un server **gata de lucru**: poate să nu ajungă la baza de date (pornește mai târziu, rețeaua are o problemă, parola s-a schimbat). Cine pornește serverul (Docker, un sistem de orchestrare, un load balancer) are nevoie de o întrebare simplă la care serverul să răspundă cinstit: „poți lucra acum?”.

Răspunsul este o rută de **stare** (*health check*): `200` dacă totul este în regulă, **`503 Service Unavailable`** dacă serverul merge, dar nu poate servi cereri. `503` spune: problema este temporară, încearcă mai târziu.

### În proiect

În `StatusController` (`api/src/status/status.controller.ts`), lângă `/api/stare` din capitolul 1:

```ts
@Public()
@Get('baza')
async checkDatabase(): Promise<{ baza_de_date: 'ok' }> {
  try {
    await this.prisma.$queryRaw`SELECT 1`;
  } catch {
    throw new ServiceUnavailableException('Baza de date nu răspunde');
  }
  return { baza_de_date: 'ok' };
}
```

`SELECT 1` este cea mai simplă interogare: nu citește nicio tabelă, dar are nevoie de o conexiune funcțională. Ruta este publică: Docker nu are cont în aplicație.

`main.ts` mai are o linie nouă, `app.enableShutdownHooks()`. La `docker compose stop`, containerul primește semnalul **SIGTERM** („oprește-te, te rog”). Cu această linie, Nest ascultă semnalul și închide aplicația în ordine: se apelează `onModuleDestroy` (conexiunea la baza de date se închide) înainte de oprire.

> [!TIP]
> Pentru verificări mai multe (spațiul pe disc, memoria, alte servicii), NestJS are pachetul oficial `@nestjs/terminus`. Pentru o singură verificare, ruta scrisă de noi este suficientă și mai ușor de urmărit.

### Rezultat

Serverul pornit cu o adresă a bazei de date la care nu răspunde nimeni (portul 5499):

```text
> curl -i localhost:3999/api/stare/baza
HTTP/1.1 503 Service Unavailable
Content-Type: application/json; charset=utf-8
Content-Length: 86

{"message":"Baza de date nu răspunde","error":"Service Unavailable","statusCode":503}

> curl localhost:3999/api/stare
{"aplicatie":"eStudent","versiune":"0.1.0","ora":"2026-12-11T08:18:01.606Z"}
```

Serverul a pornit (Prisma deschide conexiunile abia la prima interogare), iar `/api/stare` răspunde. Fără `/api/stare/baza`, Docker l-ar fi crezut gata de lucru. Testul unitar simulează baza oprită cu un mock care aruncă o eroare; testul e2e verifică `200` cu baza de test.

## 13.3 Variabilele de mediu Vite: `import.meta.env`

### Teorie

Interfața rulează **în browser**, unde nu există `process.env` și nici fișiere `.env`. Vite rezolvă problema la **construire**: citește fișierele `.env`, apoi înlocuiește în cod fiecare `import.meta.env.VITE_...` cu **valoarea** ei, ca text. Fișierele citite depind de **mod** (*mode*):

| Comanda | Modul | Fișierele citite |
|---|---|---|
| `npm run dev` | `development` | `.env`, `.env.development` |
| `npm run build` | `production` | `.env`, `.env.production` |
| `vitest` | `test` | `.env`, `.env.test` |

Trei reguli importante:

- doar variabilele care încep cu **`VITE_`** ajung în cod. Celelalte rămân pe calculatorul care construiește;
- tot ce ajunge în cod **poate citi oricine** deschide pagina (codul JavaScript se descarcă în browser). Într-o variabilă `VITE_` nu se pune **niciodată** un secret (parolă, cheie API);
- valoarea se fixează **la build**. Schimbarea ei cere o nouă construire, nu doar o repornire.

Vite are și variabile proprii: `import.meta.env.MODE` (numele modului), `DEV` și `PROD` (`true`/`false`).

### În proiect

Fișierul `web/.env.development` (intră în Git: nu conține secrete):

```text
VITE_MEDIU="dezvoltare"
```

Antetul (`web/src/components/Header.tsx`) arată o etichetă când variabila are o valoare:

```tsx
const environment = import.meta.env.VITE_MEDIU
...
{environment && <span className="mediu">{environment}</span>}
```

În build-ul de producție nu există `.env.production`, deci variabila lipsește și eticheta nu apare: cine folosește aplicația din Docker nu confundă cele două variante.

> [!NOTE]
> **Observație: tipul lui `import.meta.env`, în `web/src/vite-env.d.ts`.** Vite declară `ImportMetaEnv` cu variabilele lui (`MODE`, `DEV`, `PROD`...). Noi declarăm **încă o dată** aceeași interfață, cu variabila noastră:
> ```ts
> interface ImportMetaEnv {
>   readonly VITE_MEDIU?: string
> }
> ```
> TypeScript **unește** declarațiile cu același nume (*declaration merging*): `import.meta.env` are acum și `VITE_MEDIU`, de tipul `string | undefined`. O greșeală de scriere (`VITE_MEDUI`) devine eroare de compilare. Fișierele `.d.ts` conțin doar tipuri, fără cod.

### Rezultat

Antetul din `npm run dev`:

![Antetul cu eticheta „dezvoltare”](img/13-dezvoltare.png)

În codul JavaScript construit pentru producție (descărcat de la containerul nginx), cuvântul „dezvoltare” apare de **0** ori: `grep -c dezvoltare` pe fișierul `assets/index-DX7hcThv.js` dă `0`. Testul `web/test/header.test.tsx` schimbă variabila doar pentru un test, cu `vi.stubEnv('VITE_MEDIU', 'dezvoltare')`, și verifică că Vitest rulează în modul `test`.

## 13.4 Build-ul de producție și nginx

### Teorie

`npm run dev` pornește serverul de dezvoltare al lui Vite: transformă fișierele `.tsx` la cerere, reîncarcă pagina la fiecare salvare, are proxy-ul `/api`. E făcut pentru lucru, nu pentru utilizatori.

`npm run build` (`tsc -b && vite build`) verifică tipurile, apoi produce în `web/dist/` câteva fișiere **statice**: `index.html`, un fișier JavaScript și unul CSS, comprimate (*minified*). Numele lor conțin o **amprentă** a conținutului (`index-DX7hcThv.js`): un conținut nou are alt nume, deci browserul le poate păstra în cache oricât.

Fișierele statice le trimite un **server web**. Folosim **nginx**, foarte răspândit, mic și rapid. El mai face două lucruri:

1. **adresele aplicației.** `/studenti/7` nu este un fișier pe disc: pagina o alege React Router, în browser. Pentru orice adresă care nu este un fișier, nginx trebuie să trimită `index.html`. Altfel, reîncărcarea paginii dă `404`;
2. **proxy-ul `/api`.** Rolul proxy-ului lui Vite din dezvoltare: browserul vede o singură adresă, iar nginx trimite cererile `/api/...` mai departe, la serverul NestJS.

### În proiect

`web/nginx.conf`:

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /api/ {
        proxy_pass http://api:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        client_max_body_size 2m;
    }
}
```

`try_files $uri $uri/ /index.html` înseamnă: fișierul cerut, dacă există; altfel un folder cu acest nume; altfel `index.html`. `api` este numele serviciului din `docker-compose.yml` (13.5). `client_max_body_size` vine din capitolul 12: nginx acceptă implicit cereri de cel mult 1 MB, iar un fișier CSV aproape de limita serverului ar fi fost refuzat de nginx, cu altă pagină de eroare.

### Rezultat

Partea finală a construirii (`vite build`, în imaginea web):

```text
✓ 773 modules transformed.
dist/index.html                   0.45 kB │ gzip:   0.29 kB
dist/assets/index-B5H7TxRz.css    6.41 kB │ gzip:   1.85 kB
dist/assets/index-DX7hcThv.js   757.03 kB │ gzip: 223.56 kB
(!) Some chunks are larger than 500 kB after minification. Consider: ...
✓ built in 515ms
```

Toată aplicația ajunge la 757 kB de JavaScript, 224 kB comprimat pentru transfer. Avertismentul spune că fișierul este mare: cea mai mare parte vine din Recharts (capitolul 11). Exercițiul 1 îl împarte. Antetele trimise de nginx pentru fișierul JavaScript:

```text
Expires: Sat, 11 Dec 2027 08:18:41 GMT
Cache-Control: max-age=31536000
Cache-Control: public, immutable
```

## 13.5 Imaginile Docker și `docker compose`

### Teorie

O **imagine** Docker conține tot ce trebuie pentru rularea unui program: sistemul de bază, Node.js, pachetele, codul. Se descrie într-un **`Dockerfile`**, o listă de pași (`FROM`, `COPY`, `RUN`, `CMD`), fiecare producând un **strat** (*layer*). Straturile nemodificate se refolosesc din cache la următoarea construire.

Construirea are nevoie de mai mult decât rularea: TypeScript, Nest CLI, Prisma CLI, testele. De aceea folosim o construire **în două etape** (*multi-stage build*): prima etapă compilează, a doua pornește de la o imagine curată și copiază din prima doar rezultatul. Imaginea finală nu conține nici sursele, nici uneltele de dezvoltare.

`docker-compose.yml` descrie toate containerele aplicației și legăturile dintre ele. În **rețeaua** creată de Compose, fiecare serviciu se găsește după nume (`db`, `api`). `depends_on` cu `condition: service_healthy` pornește un serviciu doar după ce cel de care depinde este „sănătos”.

```text
 browser ──► 127.0.0.1:8088 ──► web (nginx) ──/api/──► api (NestJS, :3000) ──► db (PostgreSQL, :5432)
                                 fișierele                 healthcheck:            healthcheck:
                                 interfeței                /api/stare/baza         pg_isready
```

### În proiect

`api/Dockerfile`:

```dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --omit=optional && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

- `COPY package*.json` înainte de `COPY . .`: pasul `npm ci` (minute) se refolosește din cache cât timp pachetele nu se schimbă; o modificare în cod reface doar pașii de după.
- `npm run build` rulează întâi `prisma generate` (scriptul `prebuild`), apoi `nest build`.
- `--omit=dev --omit=optional`: doar pachetele de producție. `@prisma/client` declară Prisma CLI și TypeScript ca dependențe *peer* opționale, iar npm le-ar fi instalat; nouă ne trebuie doar la dezvoltare.
- `USER node`: serverul nu rulează ca administrator (`root`) al containerului.

`api/.dockerignore` spune ce nu se copiază cu `COPY . .`: `node_modules`, `dist`, codul generat de Prisma și, mai ales, **`.env`**. Secretele locale nu au ce căuta într-o imagine, pe care o poate descărca oricine are acces la ea.

`web/Dockerfile` are aceeași idee: etapa `node:24-alpine` rulează `npm run build`, iar imaginea finală, `nginx:1.30-alpine`, primește doar `nginx.conf` și `dist/`.

Cele două servicii noi din `docker-compose.yml`:

```yaml
api:
  build: ./api
  image: estudent-app-api
  container_name: estudent-app-api
  environment:
    DATABASE_URL: postgresql://estudent_app:estudent_app_parola@db:5432/estudent
    JWT_SECRET: ${JWT_SECRET:-laborator-estudent-cheie-secreta-de-cel-putin-32-caractere}
    TZ: Europe/Bucharest
  depends_on:
    db:
      condition: service_healthy
  healthcheck:
    test: ["CMD", "node", "-e", "fetch('http://localhost:3000/api/stare/baza').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
    interval: 30s
    timeout: 3s
    retries: 3
    start_period: 60s
    start_interval: 2s

web:
  build: ./web
  image: estudent-app-web
  container_name: estudent-app-web
  ports:
    - "127.0.0.1:${WEB_PORT:-8088}:80"
  depends_on:
    api:
      condition: service_healthy
```

- În rețeaua Compose, baza de date este `db:5432` (portul din container), nu `localhost:5440` (portul de pe calculatorul nostru).
- Serviciul `api` nu are `ports`: nu se vede din afara rețelei Docker; la el se ajunge doar prin nginx.
- Verificarea stării folosește chiar ruta din 13.2. Imaginea nu are `curl`, dar are Node.js, cu `fetch`. La pornire, Docker întreabă la 2 secunde (`start_interval`); după aceea, la 30 de secunde, ca jurnalul serverului să nu se umple cu verificări.
- `${JWT_SECRET:-...}`: valoarea din fișierul `.env` de lângă `docker-compose.yml`, sau valoarea de laborator dacă lipsește. Pe un server adevărat, cheia se generează și se scrie doar acolo.

> [!WARNING]
> `docker compose up -d db` (fără alte nume) pornește în continuare doar baza de date, pentru lucrul obișnuit. `docker compose up -d --build --wait` pornește tot: prima construire descarcă imaginile de bază și instalează pachetele de două ori, deci durează câteva minute (pe calculatorul autorului, 7 minute și jumătate). Următoarele construiri refolosesc straturile din cache.

### Rezultat

```text
> docker compose up -d --build --wait
...
 Container estudent-app-db Healthy
 Container estudent-app-api Started
 Container estudent-app-api Healthy
 Container estudent-app-web Started

> docker compose ps
NAME               IMAGE              STATUS                        PORTS
estudent-app-api   estudent-app-api   Up About a minute (healthy)   3000/tcp
estudent-app-db    postgres:18        Up 2 hours (healthy)          127.0.0.1:5440->5432/tcp
estudent-app-web   estudent-app-web   Up 9 minutes                  127.0.0.1:8088->80/tcp
```

Ordinea pornirii urmează `depends_on`: baza „healthy”, apoi serverul, apoi, după ce serverul devine „healthy”, interfața. Aplicația, la http://localhost:8088, deschisă direct la adresa `/studenti/8` (regula `try_files`), fără eticheta „dezvoltare”:

![Aplicația din Docker](img/13-docker.png)

Mărimea imaginilor:

| Imaginea | Mărimea |
|---|---|
| `node:24-alpine` (imaginea de bază) | 244 MB |
| `estudent-app-api` cu `npm ci --omit=dev` | 876 MB |
| `estudent-app-api` cu `npm ci --omit=dev --omit=optional` | 476 MB |
| `estudent-app-web` (nginx + `dist/`) | 102 MB |

Prima variantă a imaginii serverului avea 461 MB de pachete, dintre care 167 MB `@prisma/*` (Prisma Studio, motoarele CLI), 40 MB Prisma CLI și 24 MB TypeScript. Toate erau aduse ca dependențe opționale ale lui `@prisma/client`. Cu `--omit=optional` au rămas 179 MB.

Toate testele, după acest capitol:

```text
Aplicatia api/:
  [OK]   npm test
         Test Files  12 passed (12)
         Tests  32 passed (32)
         Test Files  12 passed (12)
         Tests  59 passed (59)
Aplicatia web/:
  [OK]   npm test
         Test Files  14 passed (14)
         Tests  60 passed (60)
TOATE TESTELE AU TRECUT.
```

## Testează

```powershell
docker compose up -d --build --wait
docker compose ps
```

1. Deschideți http://localhost:8088 și autentificați-vă. Reîncărcați pagina pe `/studenti/8`: pagina rămâne (nginx trimite `index.html`).
2. `curl localhost:8088/api/stare/baza` răspunde `{"baza_de_date":"ok"}`. `docker logs estudent-app-api` arată jurnalul serverului, cu interceptorul din capitolul 12.
3. Opriți baza: `docker compose stop db`. După cel mult un minut și jumătate (3 verificări la 30 de secunde), `docker compose ps` arată serverul `unhealthy`, iar `/api/stare/baza` răspunde `503`. Porniți-o la loc: `docker compose start db`.
4. În `api/.env`, scrieți `PORT=abc` și porniți `npm run start:dev`: serverul refuză să pornească. Ștergeți linia.

Oprirea: `docker compose stop` (sau `docker compose stop api web`, ca să rămână baza pentru lucru). Toate testele: `node tests/ruleaza.mjs`.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `Reflect.getMetadata is not a function` în testul configurării | `enableImplicitConversion` fără `import 'reflect-metadata'` |
| `ECONNREFUSED 127.0.0.1:5440` în containerul `api` | în container, `localhost` este containerul însuși; baza este `db:5432` |
| `/studenti/8` dă `404` după reîncărcarea paginii (în Docker) | lipsește `try_files ... /index.html` din configurarea nginx |
| `502 Bad Gateway` imediat după pornire | nginx a primit cererea înainte ca serverul să asculte; `--wait` sau `depends_on` cu `service_healthy` |
| o schimbare din `.env.development` sau din cod nu apare în Docker | interfața din Docker este construită o dată; `docker compose up -d --build` o reconstruiește |
| `import.meta.env.MEDIU` este `undefined` | variabila nu începe cu `VITE_`, deci Vite nu o pune în cod |
| fișierul `.env` cu cheia secretă ajunge în imagine | lipsește `.env` din `.dockerignore` |
| imaginea serverului are aproape 900 MB | pachetele de dezvoltare și dependențele opționale au fost instalate și în imaginea finală |

## Lucrează singur

Pornind de la `etapa-13`:

1. Împărțiți fișierul JavaScript: încărcați pagina Rapoarte doar când este deschisă, cu `React.lazy(() => import('./pages/ReportsPage.tsx'))` și `<Suspense>`. Reconstruiți și comparați mesajele lui `vite build`: Recharts ajunge într-un fișier separat. (`ReportsPage` trebuie exportată ca `default` sau adaptată în `import(...).then(...)`.)
2. Pregătiți capitolul 14: limitați încercările de autentificare cu pachetul oficial `@nestjs/throttler`. După 5 cereri `POST /api/autentificare` într-un minut, de la aceeași adresă, serverul răspunde `429 Too Many Requests`, cu mesajul „Prea multe încercări de autentificare. Încercați din nou peste un minut.”. Celelalte rute nu sunt limitate. Verificați cu testele din `etapa-14`.

## Întrebări de verificare

1. De ce verificăm configurarea la pornire, nu la prima folosire?
2. Ce diferență este între `readonly` și `Object.freeze`?
3. De ce răspunde `/api/stare/baza` cu `503` și nu cu `500`?
4. Când se fixează valoarea unei variabile `VITE_`? Ce nu trebuie pus niciodată într-o astfel de variabilă?
5. Ce face `try_files $uri $uri/ /index.html` și de ce avem nevoie de el?
6. De ce imaginea serverului se construiește în două etape?
7. De ce, în container, adresa bazei de date este `db:5432` și nu `localhost:5440`?
8. Ce rol are `depends_on` cu `condition: service_healthy`?

<details>
<summary>Răspunsuri</summary>

1. O variabilă greșită descoperită la prima cerere dă o eroare greu de legat de cauză, poate după ore, poate la un utilizator. La pornire, serverul refuză să pornească și spune exact ce lipsește sau ce este greșit, iar Docker vede imediat că serviciul nu merge.
2. `readonly` este o verificare a compilatorului TypeScript și dispare din codul JavaScript; `Object.freeze` acționează la rulare și împiedică orice modificare a obiectului. Primul prinde greșelile la scrierea codului, al doilea și pe cele care scapă compilatorului.
3. `500` înseamnă o eroare neprevăzută în server. `503 Service Unavailable` spune că serverul funcționează, dar nu poate servi cereri acum, dintr-o cauză temporară (baza nu răspunde). Docker și orice alt sistem care întreabă înțeleg că serviciul nu este gata.
4. La construire (`npm run build`) sau la pornirea lui `npm run dev`: Vite înlocuiește în cod `import.meta.env.VITE_...` cu valoarea. Codul ajunge în browserul oricui deschide pagina, deci nu se pun secrete (parole, chei).
5. Pentru o adresă cerută, nginx trimite fișierul cu acel nume, dacă există; altfel un folder; altfel `index.html`. Adresele aplicației (`/studenti/8`) nu sunt fișiere: le alege React Router în browser, după ce primește `index.html`.
6. Construirea are nevoie de unelte (TypeScript, Nest CLI, Prisma CLI, toate pachetele) pe care rularea nu le folosește. A doua etapă pornește de la o imagine curată și ia din prima doar codul compilat, plus pachetele de producție: imaginea este mai mică și conține mai puține programe care ar putea avea vulnerabilități.
7. Fiecare container are propriul `localhost`. Containerele din Compose sunt într-o rețea în care se găsesc după numele serviciului (`db`), iar PostgreSQL ascultă în containerul lui pe 5432. Portul 5440 este doar legătura de pe calculatorul nostru spre container.
8. Pornește serviciul abia după ce serviciul de care depinde trece verificarea stării (`healthcheck`), nu doar după ce containerul lui a pornit. Astfel, serverul nu pornește înaintea bazei de date, iar nginx nu pornește înaintea serverului.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-12 etapa-13 --stat
```

- `api/`:
  - pachetul `@nestjs/config`; `src/config/environment.ts` (cu testul lui) și `ConfigModule` în `AppModule`;
  - `PrismaService`, `AuthModule` și `main.ts` citesc configurarea din `ConfigService`; `main.ts` are `enableShutdownHooks()` și nu mai importă `dotenv/config`;
  - ruta `GET /api/stare/baza` (cu testele unitar și e2e);
  - `Dockerfile` și `.dockerignore`;
- `web/`: `Dockerfile`, `.dockerignore`, `nginx.conf`, `.env.development`, `src/vite-env.d.ts`, eticheta mediului în `Header.tsx`, testul `header.test.tsx`;
- `docker-compose.yml`: serviciile `api` și `web`; `.env.example`: `WEB_PORT`, `JWT_SECRET`; README: pornirea întregii aplicații;
- `tests/structura/13_docker.test.mjs`, capturile `docs/img/13-*.png`.
