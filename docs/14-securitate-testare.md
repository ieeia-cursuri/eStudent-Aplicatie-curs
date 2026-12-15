# 14. Securitate și testarea aplicației

## Obiectivul etapei

Aplicația este completă și pornește cu o comandă. În ultimul capitol o facem **mai greu de atacat** și învățăm să o verificăm **automat**. Pe server învățăm **middleware**-ul (cu antetele de securitate) și **limitarea numărului de cereri** cu pachetul oficial `@nestjs/throttler`: încercările de autentificare și mailurile trimise prin serviciul web din capitolul 12. Apoi, în locul verificării de mână din capitolele anterioare, scriem **programe care verifică programul**: teste automate. Vedem ce este un test, piramida testelor, ce sunt **mock**-urile și **fake**-urile și scriem **câteva teste demonstrative**, câte unul-două din fiecare tip: unitare, de API, de componente React și end-to-end în browser. Regulile de securitate ale capitolului sunt și ele verificate prin teste.

## Ce trebuie să știi dinainte

- [Capitolul 2](02-structura-facultatii.md): injectarea dependențelor (un serviciu își primește dependențele prin constructor).
- [Capitolul 4](04-fisa-studentului.md): funcțiile pure din `api/src/students/average.ts`.
- [Capitolul 6](06-stergere-erori-documentatie.md) și [capitolul 10](10-roluri.md): filtrele de excepții, gărzile, rolurile.
- [Capitolul 9](09-autentificare.md): autentificarea, tokenul păstrat în `localStorage`.
- [Capitolul 12](12-servicii-web.md): contractul `MailService` (clasă abstractă) și implementările lui, linkul de confirmare scris în jurnalul serverului când nu există o cheie Brevo, butonul „Retrimite mailul”.
- [Capitolul 13](13-docker.md): toată aplicația pornită din Docker, `docker compose up --wait`.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - scrii un middleware care pune antetele de securitate pe orice răspuns al API-ului;
> - limitezi încercările de autentificare: 5 pe minut pentru același cont, de la aceeași adresă, apoi `429`;
> - limitezi mailurile de confirmare: 3 pentru același student în 15 minute;
> - explici ce este un test automat, la ce folosește și ce tipuri de teste există;
> - scrii teste unitare cu Vitest: pentru o funcție pură și pentru un serviciu Nest, cu dependențele înlocuite (mock);
> - scrii teste de API cu Supertest, pe o bază de date de test, inclusiv cu un serviciu de mail fals (fake);
> - verifici prin teste regulile de securitate: un student nu vede notele altuia, limita de autentificare;
> - scrii un test de componentă React cu Testing Library;
> - scrii două teste end-to-end cu Playwright, pe toată aplicația pornită din Docker;
> - rulezi testele automat, la fiecare push pe `main`, cu GitHub Actions.

## 14.1 Middleware: antetele de securitate

### Teorie

Un **middleware** este o funcție care primește cererea și răspunsul **înaintea** oricărei alte părți din Nest: înaintea gărzilor, a interceptoarelor (cod care învelește metoda controlerului, înainte și după ea) și a pipe-urilor. Poate modifica cererea sau răspunsul, poate opri cererea ori o trimite mai departe cu `next()`. Este conceptul din Express, pe care Nest îl folosește dedesubt.

```text
cerere ─► middleware ─► gărzi ─► interceptoare ─► pipe-uri ─► metoda controlerului
          (capitolul 14)  (9, 10)   (–)             (5)
```

Ce ține de **toate** răspunsurile, indiferent de rută și de utilizator, se pune într-un middleware. Exemplul clasic: **antetele de securitate**, prin care serverul cere browserului să fie mai prudent:

| Antetul | Ce cere browserului |
|---|---|
| `X-Content-Type-Options: nosniff` | să nu „ghicească” alt tip de conținut decât cel din `Content-Type` (un JSON tratat ca HTML ar putea rula cod) |
| `X-Frame-Options: DENY` | să nu afișeze răspunsul în interiorul altei pagini (`<iframe>`), ca apărare împotriva *clickjacking* |
| `Referrer-Policy: no-referrer` | să nu trimită adresa paginii curente altor site-uri |
| `Cache-Control: no-store` | să nu păstreze răspunsul în cache: notele și datele personale nu rămân pe un calculator din laborator |

În plus, scoatem antetul `X-Powered-By: Express`, care spune oricui cu ce este făcut serverul.

### În proiect

`api/src/common/security-headers.middleware.ts`:

```ts
@Injectable()
export class SecurityHeadersMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.removeHeader('X-Powered-By');
    next(); // fara next(), cererea ar ramane blocata aici
  }
}
```

Un middleware nu se pune cu un decorator, ci se înregistrează în modul, cu rutele la care se aplică. `AppModule` implementează interfața `NestModule`:

```ts
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(SecurityHeadersMiddleware).forRoutes('*path');
  }
}
```

`'*path'` înseamnă „toate rutele” (în NestJS 12, un `*` are nevoie de un nume).

> [!TIP]
> Pentru aplicațiile reale există biblioteca **helmet** (`app.use(helmet())`), care pune o listă mai lungă de antete, inclusiv `Content-Security-Policy`. Aici le-am scris de mână, ca să se vadă ce face fiecare.

### Rezultat

O cerere fără token, refuzată de garda din capitolul 9:

```text
> curl -i localhost:3000/api/studenti
HTTP/1.1 401 Unauthorized
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
Cache-Control: no-store
Content-Type: application/json; charset=utf-8
Content-Length: 72
ETag: W/"48-kJkCZrbTO6OQkCu/2NdSCiZFUTg"
...

{"message":"Autentificați-vă","error":"Unauthorized","statusCode":401}
```

Antetele sunt și pe răspunsul `401`: middleware-ul a rulat **înaintea** gărzii. Un interceptor nu ar fi văzut această cerere: garda a refuzat-o înainte de el. `X-Powered-By` lipsește. Un test pentru antete este exercițiul 5 de la sfârșitul capitolului.

## 14.2 Limitarea încercărilor de autentificare: `@nestjs/throttler`

### Teorie

Cine nu știe parola poate încerca mii de parole pe minut (atac prin **forță brută**). Parolele scurte sau des folosite cad repede. Apărarea este **limitarea ratei** (*rate limiting*): după un număr de încercări într-un interval, serverul refuză cererile cu **`429 Too Many Requests`**. Antetul `Retry-After` spune după câte secunde se poate reîncerca.

Limita se numără după o **cheie**. Cheia obișnuită este adresa IP a clientului. Într-un laborator însă, toți studenții ies pe internet cu **aceeași** adresă (prin NAT), deci o limită de 5 pe adresă i-ar bloca pe toți după primele 5 autentificări de la începutul orei. Folosim cheia **adresă + nume de utilizator**: cine încearcă parole la un cont este oprit, iar colegii lui intră în continuare.

Pachetul oficial **`@nestjs/throttler`** are garda `ThrottlerGuard` și modulul `ThrottlerModule`, cu limitele. Cheia o dă metoda `getTracker` a gărzii, pe care o putem rescrie într-o clasă derivată.

### În proiect

Instalăm pachetul, din rădăcină, pentru `api` (versiunea 6, compatibilă cu NestJS 12):

```powershell
npm install @nestjs/throttler@6 -w api
```

Garda, în `api/src/auth/sign-in-throttler.guard.ts`:

```ts
@Injectable()
export class SignInThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, any>): Promise<string> {
    const body = req.body as { nume_utilizator?: unknown } | undefined;
    const username = typeof body?.nume_utilizator === 'string' ? body.nume_utilizator.trim().toLowerCase() : '';
    return `${String(req.ip)}|${username}`;
  }
}
```

Limita, în `AuthModule`: 5 cereri în 60 000 ms, cu mesajul nostru:

```ts
ThrottlerModule.forRoot({
  throttlers: [{ ttl: 60_000, limit: 5 }],
  errorMessage: 'Prea multe încercări de autentificare. Încercați din nou peste un minut.',
}),
```

Garda se pune **doar** pe ruta de autentificare (`AuthController`), deci celelalte rute nu sunt limitate:

```ts
@Public()
@UseGuards(SignInThrottlerGuard)
@Post()
@HttpCode(200)
signIn(@Body() dto: SignInDto) { ... }
```

O problemă apare în Docker (capitolul 13): toate cererile vin de la nginx, deci `req.ip` este adresa containerului nginx, aceeași pentru toți. nginx pune adresa reală a browserului în antetul `X-Forwarded-For`, iar `main.ts` îi spune lui Express în cine să aibă încredere:

```ts
app.set('trust proxy', 'loopback, uniquelocal');
```

Adică: crede `X-Forwarded-For` doar dacă cererea vine de la un proxy de pe același calculator sau dintr-o rețea privată (cum este rețeaua Docker). Unui client oarecare nu-i credem antetul: altfel, un atacator și-ar schimba „adresa” la fiecare cerere și ar ocoli limita.

> [!NOTE]
> **Observație: `extends` și `override`.** `SignInThrottlerGuard` moștenește tot ce face `ThrottlerGuard` (numărarea, răspunsul `429`, antetul `Retry-After`) și schimbă o singură metodă, `getTracker`. Cuvântul `override` cere compilatorului să verifice că metoda chiar există în clasa de bază: dacă o versiune nouă a pachetului ar redenumi-o, am primi o eroare de compilare, nu o gardă care tace. Metoda este `protected`: o pot folosi și rescrie clasele derivate, dar nu și restul codului.

> [!WARNING]
> Limita se ține în memoria serverului. Dacă repornește serverul, numărătoarea o ia de la zero, iar mai multe servere în paralel ar avea fiecare numărătoarea lui. Pentru mai multe servere, `@nestjs/throttler` poate folosi o memorie comună (de exemplu Redis).

### Rezultat

Cinci parole greșite pentru `profesor`, apoi parola corectă, apoi alt cont:

```text
> 6 x curl -X POST localhost:3000/api/autentificare -H "Content-Type: application/json" -d '{"nume_utilizator":"profesor","parola":"gresita"}'
401 401 401 401 401 429

> curl -i -X POST localhost:3000/api/autentificare -H "Content-Type: application/json" -d '{"nume_utilizator":"profesor","parola":"estudent2026"}'
HTTP/1.1 429 Too Many Requests
Retry-After: 60
{"statusCode":429,"message":"Prea multe încercări de autentificare. Încercați din nou peste un minut."}

> curl -X POST localhost:3000/api/autentificare -H "Content-Type: application/json" -d '{"nume_utilizator":"secretariat","parola":"estudent2026"}'
secretariat: 200
```

Nici parola corectă nu mai trece în acel minut, iar colegul (`secretariat`, de la aceeași adresă) intră. În interfață, mesajul serverului apare ca orice eroare (capitolul 6):

![Mesajul limitei de autentificare](img/14-limita.png)

## 14.3 Aceeași limită pentru serviciul web: „Retrimite mailul”

### Teorie

Limitarea ratei nu apără doar parolele. Orice rută care **consumă o resursă limitată** are nevoie de ea. Butonul „Retrimite mailul” din capitolul 12 apelează un serviciu web plătit pe cantitate: planul gratuit Brevo are 300 de mailuri pe zi, iar fiecare mail ajunge în căsuța unui om. Pauza de 60 de secunde din interfață ajută utilizatorul cinstit, dar nu oprește un script care trimite cereri direct la server.

Cheia este acum **studentul**, nu adresa: oricine ar apăsa butonul (doi secretari, un script), același student primește cel mult 3 mailuri în 15 minute. Ceilalți studenți nu sunt afectați.

### În proiect

O a doua gardă derivată, `api/src/email-confirmation/resend-throttler.guard.ts`, cu altă cheie și alt mesaj:

```ts
@Injectable()
export class ResendThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, any>): Promise<string> {
    const params = req.params as { id?: string } | undefined;
    return `student:${params?.id ?? ''}`;
  }

  protected override async getErrorMessage(): Promise<string> {
    return 'S-au trimis deja 3 mailuri de confirmare pentru acest student. Încercați din nou peste 15 minute.';
  }
}
```

Limita, pe ruta din `EmailConfirmationController`. Decoratorul `@Throttle` înlocuiește, doar aici, limita din `ThrottlerModule` (5 pe minut):

```ts
@Roles('secretariat')
@UseGuards(ResendThrottlerGuard)
@Throttle({ default: { limit: 3, ttl: 15 * 60_000 } })
@Post('studenti/:id/confirmare-email')
@HttpCode(200)
async resend(@Param('id', ParseIntPipe) id: number) { ... }
```

Gărzile globale (autentificarea, rolurile) rulează înaintea celor puse cu `@UseGuards`: o cerere fără token sau a unui profesor este refuzată cu `401`/`403` și nu se numără. Regula se poate verifica și printr-un test, cu serviciul de mail fals din secțiunea 14.7 (exercițiul 4).

### Rezultat

Un student nou (cheia 63, primul mail plecat la adăugare), apoi patru apăsări pe „Retrimite”, cu `curl`:

```text
> 3 x curl -X POST localhost:3000/api/studenti/63/confirmare-email -H "Authorization: Bearer $token"
200 200 200

> curl -i -X POST localhost:3000/api/studenti/63/confirmare-email -H "Authorization: Bearer $token"
HTTP/1.1 429 Too Many Requests
Retry-After: 900
{"statusCode":429,"message":"S-au trimis deja 3 mailuri de confirmare pentru acest student. Încercați din nou peste 15 minute."}
```

În interfață, mesajul apare lângă buton, ca orice eroare a serverului:

![Limita pentru Retrimite mailul](img/14-retrimite-limita.png)

## 14.4 Ce este testarea și de ce

### Teorie

Un **test automat** este un mic program care pornește o parte a aplicației, îi dă niște date și **verifică** rezultatul. Dacă rezultatul nu este cel așteptat, testul „pică” și spune exact ce a primit și ce aștepta.

Verificarea de mână din capitolele 1–13 (și din secțiunile 14.1–14.3) este bună când scrii codul. Testele automate aduc ceva în plus:

- **se repetă fără efort**: o verificare care durează un minut de mână rulează în câteva milisecunde, oricât de des;
- **prind regresiile**: o schimbare de azi care strică, fără să observi, ceva ce mergea ieri (o regresie);
- **dau curaj la schimbări**: poți rescrie o funcție știind că testele îți spun dacă a rămas corectă;
- **documentează**: numele testelor spun ce trebuie să facă aplicația („un student nu vede fișa altui student”).

Un test are de obicei trei pași, numiți în engleză *Arrange – Act – Assert*:

```text
pregătește  ─►  execută  ─►  verifică
(datele)        (codul)       (rezultatul: expect)
```

Testele nu dovedesc că aplicația nu are greșeli: arată doar că, în cazurile încercate, se comportă cum ne așteptăm. De aceea alegem cu grijă **ce** testăm: regulile importante și cazurile în care se greșește ușor.

**Piramida testelor.** Testele se împart după cât de mult din aplicație pornesc:

```text
                 /\
                /  \      end-to-end (E2E): browserul adevărat, toată aplicația
               /____\     puține, lente (secunde), aproape de utilizator
              /      \
             / API /   \  integrare: serverul întreg, cu baza de date, prin HTTP
            / integrare \ câteva, de ordinul zecilor de milisecunde
           /____________\
          /              \
         /    unitare     \  o funcție sau o clasă, izolată de restul
        /__________________\ multe, foarte rapide (milisecunde)
```

Jos sunt multe teste mici și rapide, sus puține teste mari și lente. Un test unitar care pică arată exact funcția greșită. Un test E2E care pică spune doar că „ceva” nu merge, dar verifică lucruri pe care testele mici nu le văd: că toate piesele merg împreună.

### În proiect

În acest capitol scriem câte un exemplu din fiecare tip (în total 13 teste):

| Tipul | Ce verifică | Uneltele | Fișierele |
|---|---|---|---|
| unitar | o funcție pură; un serviciu Nest cu dependențe simulate | Vitest, `@nestjs/testing` | `api/src/**/*.spec.ts` |
| API (integrare) | rutele serverului, cu baza de test | Vitest, Supertest | `api/test/*.e2e-spec.ts` |
| componentă | o componentă React, într-un browser simulat | Vitest, Testing Library, jsdom | `web/test/*.test.tsx` |
| end-to-end | aplicația din Docker, într-un browser adevărat | Playwright | `baza-si-teste/e2e/tests/*.spec.ts` |

Toate (în afară de cele E2E, care durează câteva minute) se rulează cu o comandă, din rădăcina proiectului, cu Docker pornit:

```powershell
node baza-si-teste/tests/ruleaza.mjs
```

### Rezultat

```text
Pornesc baza de test (estudent-app-test, creata din baza-si-teste/sql/)...
Aplicatia api/:
  [OK]   npm test
         Test Files  2 passed (2)
         Tests  4 passed (4)
         Test Files  3 passed (3)
         Tests  5 passed (5)
Aplicatia web/:
  [OK]   npm test
         Test Files  1 passed (1)
         Tests  2 passed (2)
Testele end-to-end (baza-si-teste/e2e/):
  [--]   nerulate (node baza-si-teste/tests/ruleaza.mjs --e2e)
TOATE TESTELE AU TRECUT.
```

În `api/`: 4 teste unitare (în 2 fișiere) și 5 teste de API (în 3 fișiere). În `web/`: 2 teste de componentă. Scriptul îl explicăm în 14.7.

## 14.5 Primul test unitar: Vitest

### Teorie

**Vitest** este un *test runner*: găsește fișierele de test, le rulează și afișează rezultatul. În fișierul de test folosim trei funcții:

- `describe('nume', () => { ... })` grupează testele unei funcții sau ale unei clase;
- `it('ce face', () => { ... })` este **un test**; numele spune, ca o propoziție, ce verifică;
- `expect(valoare)` începe o verificare, urmată de un *matcher*: `toBe(9.44)` (egal, pentru valori simple), `toEqual({...})` (același conținut, pentru obiecte și liste), `toMatchObject({...})` (conține cel puțin aceste câmpuri), `toBeNull()`, `toHaveLength(3)`, `toThrow(...)`.

Cele mai ușor de testat sunt **funcțiile pure** (capitolul 4): rezultatul depinde doar de argumente, deci testul nu are nevoie de bază de date, de server sau de browser.

### În proiect

Instalăm Vitest, din rădăcină, pentru `api` (ca *devDependency*: e nevoie de el doar la dezvoltare, nu și în imaginea Docker):

```powershell
npm install -D vitest@4 -w api
```

Configurarea, `api/vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

// Testele unitare (capitolul 14): fisierele *.spec.ts de langa cod, fara baza de date.
export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts'],
    // fara cheie Brevo in teste: niciun mail real, oricare ar fi continutul lui api/.env
    env: { BREVO_API_KEY: '' },
  },
});
```

Testul stă lângă fișierul testat, cu terminația `.spec.ts`. `api/src/students/average.spec.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { weightedAverage } from './average.js';

// Test unitar: o functie pura, fara Nest si fara baza de date.
// describe grupeaza testele unei functii; fiecare it este un test, cu un nume care spune ce verifica.
describe('weightedAverage', () => {
  it('pondereaza notele cu creditele', () => {
    // (9 x 5 + 10 x 4) / 9 = 85 / 9 = 9,444... rotunjit la 9,44
    const average = weightedAverage([
      { nota: 9, credite: 5 },
      { nota: 10, credite: 4 },
    ]);
    expect(average).toBe(9.44);
  });

  it('intoarce null cand nu exista note', () => {
    expect(weightedAverage([])).toBeNull();
  });
});
```

Primul test verifică un caz obișnuit, calculat de mână în comentariu. Al doilea verifică un **caz-limită**, unde se greșește ușor: fără note, media nu este `0` și nici `NaN` (împărțire la zero), ci `null`.

Scripturile din `api/package.json`:

```json
"test": "tsc --noEmit && vitest run && vitest run --config ./vitest.config.e2e.ts",
"test:unit": "vitest run",
"test:e2e": "vitest run --config ./vitest.config.e2e.ts",
"pretest": "prisma generate",
```

`npm test` verifică întâi tipurile (`tsc --noEmit`, și pentru fișierele de test), apoi rulează testele unitare și testele de API (14.7). `pretest` generează clientul Prisma, ca la `prebuild`.

### Rezultat

```powershell
npm run test:unit -w api -- --reporter=verbose
```

```text
 ✓ src/students/average.spec.ts > weightedAverage > pondereaza notele cu creditele 2ms
 ✓ src/students/average.spec.ts > weightedAverage > intoarce null cand nu exista note 0ms
 ✓ src/auth/auth.service.spec.ts > AuthService.signIn > parola corecta: tokenul si utilizatorul, fara hash-ul parolei 211ms
 ✓ src/auth/auth.service.spec.ts > AuthService.signIn > parola gresita: 401 si niciun token 10ms

 Test Files  2 passed (2)
      Tests  4 passed (4)
```

(`--reporter=verbose` afișează fiecare test; `--` trece opțiunea mai departe, lui Vitest.) Un test trebuie să poată și **să pice**. Dacă schimbăm, ca încercare, valoarea așteptată în `9.45`, Vitest arată exact ce a primit, ce aștepta și linia:

```text
 FAIL  src/students/average.spec.ts > weightedAverage > pondereaza notele cu creditele
AssertionError: expected 9.44 to be 9.45 // Object.is equality

- Expected
+ Received

- 9.45
+ 9.44

 ❯ src/students/average.spec.ts:13:21
     11|       { nota: 10, credite: 4 },
     12|     ]);
     13|     expect(average).toBe(9.45);
       |                     ^
     14|   });
     15|

 Test Files  1 failed | 1 passed (2)
      Tests  1 failed | 3 passed (4)
```

> [!TIP]
> Când scrieți un test nou, faceți-l o dată să pice (schimbați valoarea așteptată sau codul). Un test care trece oricum nu verifică nimic.

## 14.6 Mock-uri și fake-uri: testul unitar al unui serviciu

### Teorie

Un serviciu Nest are **dependențe**: `AuthService` primește prin constructor `PrismaService` (baza de date) și `JwtService` (tokenul). Pentru un test unitar nu vrem baza de date: o înlocuim cu o **dublură de test** (*test double*), un obiect care se dă drept dependența reală. Două feluri des întâlnite:

- **mock** (obiect simulat): un obiect cu metode „goale”, cărora testul le spune ce să întoarcă și pe care le întreabă apoi cum au fost apelate. În Vitest, `vi.fn()` creează o funcție simulată: `mockResolvedValue(x)` o face să întoarcă o promisiune cu `x`, iar `expect(f).toHaveBeenCalledWith(...)` verifică argumentele primite;
- **fake** (implementare falsă): o implementare adevărată, dar simplă, a aceluiași contract. De exemplu, un serviciu de mail care nu trimite nimic, doar ține minte mesajele (14.7).

Înlocuirea este ușoară datorită **injectării dependențelor** (capitolul 2): serviciul nu-și creează singur dependențele, le primește. Pachetul `@nestjs/testing` creează un modul Nest doar pentru test (`Test.createTestingModule`), în care spunem, pentru fiecare dependență, ce obiect să primească serviciul (`useValue`).

### În proiect

Instalăm, tot pentru `api`, pachetul de testare al lui Nest și Supertest (folosit în 14.7):

```powershell
npm install -D @nestjs/testing@12 supertest@7 @types/supertest@7 -w api
```

`api/src/auth/auth.service.spec.ts`:

```ts
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

// Test unitar pentru un serviciu Nest: AuthService primeste prin constructor PrismaService si
// JwtService. In test le inlocuim cu obiecte simulate (mock), deci testul nu are nevoie de baza de date.
describe('AuthService.signIn', () => {
  // mock-urile: doar metodele pe care le foloseste serviciul; vi.fn() tine minte cum a fost apelata
  const prisma = { utilizatori: { findUnique: vi.fn() } };
  const jwt = { signAsync: vi.fn() };
  // un utilizator ca cel din baza de date, cu hash-ul parolei "corecta" (cost mic: testul ramane rapid)
  const user = {
    pk_utilizator: 1,
    nume_utilizator: 'secretariat',
    parola_hash: bcrypt.hashSync('corecta', 4),
    nume_complet: 'Secretariatul facultății',
    rol: 'secretariat',
    pk_student: null,
  };
  let service: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.utilizatori.findUnique.mockResolvedValue(user); // "baza de date" gaseste utilizatorul
    jwt.signAsync.mockResolvedValue('tokenul');
    // un modul Nest doar pentru test: serviciul real, dependentele inlocuite (useValue)
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('parola corecta: tokenul si utilizatorul, fara hash-ul parolei', async () => {
    const session = await service.signIn('secretariat', 'corecta');
    expect(session.token).toBe('tokenul');
    expect(session.utilizator).not.toHaveProperty('parola_hash');
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 1, nume_utilizator: 'secretariat' });
  });

  it('parola gresita: 401 si niciun token', async () => {
    await expect(service.signIn('secretariat', 'gresita')).rejects.toThrow(UnauthorizedException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });
});
```

Pe rând:

- `beforeEach` rulează înaintea **fiecărui** test: `vi.resetAllMocks()` șterge ce au ținut minte mock-urile la testul anterior, iar testele nu se influențează unul pe altul;
- `findUnique` simulat întoarce mereu utilizatorul pregătit: serviciul crede că l-a găsit în baza de date;
- primul test verifică rezultatul (tokenul, utilizatorul fără `parola_hash`) și **cum** a fost apelat `JwtService`: ce date intră în token;
- al doilea test verifică o eroare. `signIn` este `async`, deci eroarea vine ca promisiune respinsă: `await expect(...).rejects.toThrow(...)`. Apoi verificăm că nu s-a creat niciun token.

Parolele rămân verificate de `bcrypt`, cel adevărat: testăm logica serviciului, nu o înlocuim.

> [!NOTE]
> **Observație: obiecte „de aceeași formă”.** `prisma` din test nu este un `PrismaService`, ci un obiect literal cu o singură metodă. Nest îl dă totuși serviciului, pentru că `useValue` acceptă orice valoare. TypeScript verifică tipurile la compilare, dar la rulare serviciul folosește doar ce apelează (`utilizatori.findUnique`): obiectul simulat trebuie să aibă exact acele metode.

### Rezultat

Cele două teste rulează în aproximativ 0,2 secunde, fără bază de date (rezultatul din 14.5). Dacă în `AuthService` am uita să scoatem `parola_hash` din răspuns, primul test ar pica la `not.toHaveProperty('parola_hash')`.

## 14.7 Testele de API: Supertest și baza de test

### Teorie

Un **test de API** (de integrare) pornește **toată** aplicația Nest, cu modulele, gărzile, validarea și baza de date, și îi trimite cereri HTTP. Verifică ce nu văd testele unitare: că piesele merg împreună (ruta, garda, DTO-ul, serviciul, SQL-ul).

- **Supertest** trimite cereri direct serverului HTTP din memorie, fără să deschidă un port: `request(server).get('/api/studenti').expect(401)`.
- Testele nu folosesc baza de lucru (pe care o modificăm în timpul lucrului), ci o **bază de test** separată, creată din aceleași scripturi `baza-si-teste/sql/`: datele sunt mereu cele din `baza-si-teste/sql/02_date.sql`, deci rezultatele se pot verifica exact.
- Ce nu vrem să se întâmple cu adevărat (un mail trimis prin Brevo) înlocuim cu un **fake**.

### În proiect

**Baza de test**, `baza-si-teste/tests/docker-compose.test.yml`: un container separat, `estudent-app-test`, pe portul `55440`, cu datele ținute în memorie (`tmpfs`), deci la fiecare rulare baza pornește de la zero, iar baza de lucru nu se atinge.

**Pornirea aplicației în teste**, `api/test/app.ts`:

```ts
// Porneste toata aplicatia pentru teste, cu aceleasi setari ca serverul real (configureApp),
// dar fara sa asculte pe un port: Supertest trimite cererile direct serverului HTTP din memorie.
// change: o functie care poate inlocui un provider inainte de pornire (de exemplu, serviciul de mail).
export async function startApp(
  change?: (builder: ReturnType<typeof Test.createTestingModule>) => void,
): Promise<INestApplication<App>> {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  change?.(builder);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}
```

Aici se vede de ce, din capitolul 1, setările comune stau în `configureApp`: serverul din teste are exact prefixul `/api`, validarea și filtrele serverului real. Tot aici, `tokenFor(app, 'secretariat')` se autentifică și întoarce tokenul.

**Un test de API**, `api/test/auth.e2e-spec.ts`:

```ts
describe('Autentificarea (API)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await startApp(); // o data, inaintea tuturor testelor din fisier
  });

  afterAll(async () => {
    await app.close();
  });

  it('cu parola corecta: 200, tokenul si utilizatorul', async () => {
    const r = await request(app.getHttpServer())
      .post('/api/autentificare')
      .send({ nume_utilizator: 'secretariat', parola: LAB_PASSWORD })
      .expect(200);
    expect(r.body.token.split('.')).toHaveLength(3); // un JWT: antet.continut.semnatura
    expect(r.body.utilizator).toMatchObject({ nume_utilizator: 'secretariat', rol: 'secretariat' });
  });

  it('fara token, rutele protejate raspund 401', async () => {
    const r = await request(app.getHttpServer()).get('/api/studenti').expect(401);
    expect(r.body.message).toBe('Autentificați-vă');
  });
});
```

Pornirea unei aplicații Nest durează, deci o facem o singură dată pe fișier (`beforeAll`) și o închidem la final (`afterAll`, altfel conexiunea la bază rămâne deschisă).

**Un fake: serviciul de mail.** În capitolul 12, restul aplicației cere un `MailService` (clasa abstractă) și nu știe cine trimite mailul. În teste punem în locul lui `api/test/fake-mail.service.ts`:

```ts
// Serviciul de mail FALS (fake), pentru teste: nu trimite nimic, doar tine minte mesajele.
// Extinde aceeasi clasa abstracta ca BrevoMailService si ConsoleMailService (capitolul 12),
// deci il putem pune in locul lor fara sa schimbam nimic in restul aplicatiei.
export class FakeMailService extends MailService {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}
```

`overrideProvider(MailService).useValue(mail)` înlocuiește providerul înainte de pornirea aplicației. `api/test/email-confirmation.e2e-spec.ts` (fragment):

```ts
beforeAll(async () => {
  // MailService (clasa abstracta) este tokenul providerului: il inlocuim cu serviciul fals
  app = await startApp((builder) => builder.overrideProvider(MailService).useValue(mail));
});

it('studentul nou primeste un mail cu linkul, iar linkul confirma adresa', async () => {
  const token = await tokenFor(app, 'secretariat');
  const r = await request(app.getHttpServer())
    .post('/api/studenti')
    .set('Authorization', `Bearer ${token}`)
    .send({ nume_student: 'Testescu', prenume_student: 'Elena', email: 'elena.testescu@student.exemplu.ro' })
    .expect(201);
  created = r.body.pk_student;

  // "mailul" trimis: il citim din serviciul fals, nu dintr-o casuta de mail
  expect(mail.sent).toHaveLength(1);
  expect(mail.sent[0]!.to).toBe('elena.testescu@student.exemplu.ro');
  const link = /token=([\w-]+)/.exec(mail.sent[0]!.text);
  expect(link).not.toBeNull();

  // studentul deschide linkul: adresa este confirmata
  const c = await request(app.getHttpServer())
    .post('/api/confirmare-email')
    .send({ token: link![1] })
    .expect(200);
  expect(c.body.email).toBe('elena.testescu@student.exemplu.ro');
});
```

Testul parcurge drumul din capitolul 12 fără cheie API și fără nicio cerere către Brevo: studentul nou, mailul cu linkul, confirmarea. `afterAll` șterge studentul adăugat (curățenie), ca baza de test să rămână cum era.

**Configurarea testelor de API**, `api/vitest.config.e2e.ts`: fișierele `test/**/*.e2e-spec.ts`, un timp de așteptare mai lung (30 s, pentru calculatoarele lente) și `fileParallelism: false`: fișierele folosesc aceeași bază de date, deci rulează pe rând.

**Scriptul `baza-si-teste/tests/ruleaza.mjs`** face, în ordine: pornește baza de test (`docker compose -f baza-si-teste/tests/docker-compose.test.yml up -d --wait`), rulează `npm test` în `api/` și în `web/` cu variabilele de test (`DATABASE_URL` spre portul 55440, o cheie JWT de test, `BREVO_API_KEY` gol), apoi oprește și șterge baza de test. Variabilele setate de script au prioritate față de `api/.env`.

### Rezultat

Cu baza de test pornită de mână, doar testele de API:

```powershell
docker compose -f baza-si-teste/tests/docker-compose.test.yml up -d --wait
$env:DATABASE_URL = "postgresql://estudent_app:estudent_app_parola@127.0.0.1:55440/estudent"
npm run test:e2e -w api -- --reporter=verbose
docker compose -f baza-si-teste/tests/docker-compose.test.yml down
```

```text
 ✓ test/security.e2e-spec.ts > Securitatea (API) > un student nu vede fisa (si notele) altui student, dar o vede pe a lui 335ms
 ✓ test/security.e2e-spec.ts > Securitatea (API) > dupa 5 incercari intr-un minut pentru acelasi cont: 429 474ms
 ✓ test/email-confirmation.e2e-spec.ts > Confirmarea adresei de email (API, cu un serviciu de mail fals) > studentul nou primeste un mail cu linkul, iar linkul confirma adresa 299ms
 ✓ test/auth.e2e-spec.ts > Autentificarea (API) > cu parola corecta: 200, tokenul si utilizatorul 212ms
 ✓ test/auth.e2e-spec.ts > Autentificarea (API) > fara token, rutele protejate raspund 401 11ms

 Test Files  3 passed (3)
      Tests  5 passed (5)
```

Testele din `security.e2e-spec.ts` sunt explicate în secțiunea următoare.

## 14.8 Securitatea, verificată prin teste

### Teorie

Regulile de **securitate** sunt printre cele mai bune lucruri de testat: o regulă de acces uitată nu se vede în interfață (butonul lipsește oricum), dar API-ul ar răspunde oricui îl apelează direct, cu `curl`. Iar o limită care „nu mai merge” după o schimbare nu o observă nimeni până la primul atac. Verificăm două reguli:

- **autorizarea** (capitolul 10): un student vede doar situația lui, nu fișa și notele altui student;
- **limitarea încercărilor de autentificare** (14.2): după 5 încercări într-un minut pentru același cont, `429`.

### În proiect

Testele, `api/test/security.e2e-spec.ts`, pornesc aplicația ca în 14.7 (`startApp`, `tokenFor`):

```ts
it('un student nu vede fisa (si notele) altui student, dar o vede pe a lui', async () => {
  const token = await tokenFor(app, 'ioana.andries'); // studentul cu pk_student = 1
  const r = await request(app.getHttpServer())
    .get('/api/studenti/2')
    .set('Authorization', `Bearer ${token}`)
    .expect(403);
  expect(r.body.message).toBe('Nu aveți dreptul să faceți această operație');
  await request(app.getHttpServer()).get('/api/situatia-mea').set('Authorization', `Bearer ${token}`).expect(200);
});

it('dupa 5 incercari intr-un minut pentru acelasi cont: 429', async () => {
  const signIn = (parola: string) =>
    request(app.getHttpServer()).post('/api/autentificare').send({ nume_utilizator: 'profesor', parola });
  for (let i = 0; i < 5; i++) await signIn('gresita').expect(401);
  const r = await signIn(LAB_PASSWORD).expect(429); // nici parola corecta nu mai trece
  expect(r.body.message).toBe('Prea multe încercări de autentificare. Încercați din nou peste un minut.');
});
```

Primul test verifică și partea „permisă” (`/api/situatia-mea` răspunde `200`): un test care verifică doar refuzul ar trece și dacă studentul n-ar mai avea acces la nimic. Al doilea test face exact ce ați făcut de mână în 14.2, cu `curl`: cinci parole greșite, apoi parola corectă, refuzată.

> [!NOTE]
> **Observație: de ce merge testul limitei.** Fiecare fișier de test își pornește aplicația lui, cu `startApp` în `beforeAll`, deci numărătoarea limitei (ținută în memoria serverului, 14.2) începe de la zero. În fișier, doar testul limitei folosește contul `profesor`; primul test se autentifică ca `ioana.andries`, deci cu altă cheie (adresă + nume de utilizator), și nu consumă din cele 5 încercări ale lui `profesor`.

### Rezultat

Testele trec (rezultatul din 14.7). Ca să vedem că al doilea test chiar apără limita, punem garda în comentariu (`// @UseGuards(SignInThrottlerGuard)` în `AuthController`) și rulăm din nou testele:

```text
 × dupa 5 incercari intr-un minut pentru acelasi cont: 429 567ms
 FAIL  test/security.e2e-spec.ts > Securitatea (API) > dupa 5 incercari intr-un minut pentru acelasi cont: 429
Error: expected 429 "Too Many Requests", got 200 "OK"
 ❯ test/security.e2e-spec.ts:33:42
      Tests  1 failed | 1 passed (2)
```

Fără gardă, a șasea cerere, cu parola corectă, primește `200`: o schimbare care ar scoate limita (din greșeală, la o rescriere a controlerului) este prinsă de test. Apoi scoatem comentariul.

## 14.9 Testele componentelor: Testing Library

### Teorie

O componentă React se poate testa fără browser și fără server: Vitest o desenează într-un **browser simulat**, **jsdom** (un DOM scris în JavaScript). **Testing Library** dă funcțiile cu care testul folosește pagina ca un om:

- `render(<Componenta ... />)` desenează componenta;
- `screen.getByLabelText('...')`, `screen.getByRole('button', { name: '...' })` găsesc elemente după eticheta sau rolul lor, cum le găsește un utilizator (sau un cititor de ecran), nu după clase CSS;
- `fireEvent.change(...)`, `fireEvent.click(...)` simulează acțiunile utilizatorului.

Cel mai simplu de testat este o componentă care primește totul prin **props** (capitolul 1): testul alege props-urile și verifică ce se vede.

### În proiect

Instalăm, pentru `web`:

```powershell
npm install -D vitest@4 jsdom@29 @testing-library/react@16 @testing-library/dom@10 -w web
```

În `web/vite.config.ts`, Vitest folosește aceeași configurare ca Vite; adăugăm doar mediul de test (`defineConfig` se importă acum din `vitest/config`, care știe și de blocul `test`):

```ts
  // capitolul 14: testele componentelor ruleaza intr-un browser simulat (jsdom)
  test: {
    environment: 'jsdom',
  },
```

În `web/tsconfig.app.json`, `"include": ["src", "test"]` (verificarea tipurilor cuprinde și testele), iar în `web/package.json`, scriptul `"test": "tsc -b && vitest run"`.

`web/test/grades-table.test.tsx` testează tabelul catalogului (capitolul 7):

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GradesTable } from '../src/components/GradesTable.tsx'

// dupa fiecare test, pagina simulata (jsdom) se goleste
afterEach(cleanup)

// Testul unei componente izolate: o desenam cu props alese de noi, fara server si fara router.
const rows = [
  { pk_student_grupa: 30, pk_student: 7, nume_student: 'Hogaș', prenume_student: 'Ionel', nota: null, data_examen: null },
  { pk_student_grupa: 31, pk_student: 9, nume_student: 'Ichim', prenume_student: 'Andrei', nota: 8, data_examen: null },
]

describe('GradesTable', () => {
  it('afiseaza notele existente si campuri goale pentru celelalte', () => {
    render(<GradesTable rows={rows} edits={new Map()} onChange={() => {}} />)
    // campurile se cauta dupa eticheta lor (aria-label), ca un utilizator sau un cititor de ecran
    expect(screen.getByLabelText<HTMLInputElement>('Nota Hogaș Ionel').value).toBe('')
    expect(screen.getByLabelText<HTMLInputElement>('Nota Ichim Andrei').value).toBe('8')
  })

  it('anunta parintele la fiecare schimbare (onChange)', () => {
    const onChange = vi.fn() // o functie simulata, care tine minte cum a fost apelata
    render(<GradesTable rows={rows} edits={new Map()} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText('Nota Hogaș Ionel'), { target: { value: '10' } })
    expect(onChange).toHaveBeenCalledWith(30, '10')
  })
})
```

Al doilea test folosește un mock (14.6) ca props: `onChange` este o funcție simulată, iar testul verifică faptul că tabelul o apelează cu cheia liniei și valoarea scrisă. `afterEach(cleanup)` golește pagina simulată după fiecare test, ca al doilea test să nu găsească și tabelul desenat de primul.

### Rezultat

```powershell
npm test -w web -- --reporter=verbose
```

```text
 ✓ test/grades-table.test.tsx > GradesTable > afiseaza notele existente si campuri goale pentru celelalte 99ms
 ✓ test/grades-table.test.tsx > GradesTable > anunta parintele la fiecare schimbare (onChange) 23ms

 Test Files  1 passed (1)
      Tests  2 passed (2)
```

## 14.10 Testele end-to-end: Playwright

### Teorie

Un test **end-to-end** (E2E, „cap-coadă”) folosește aplicația exact ca un om: un **browser adevărat** deschide paginile, completează formulare și apasă butoane, pe toată aplicația pornită, cu serverul, nginx și baza de date. Verifică ce nu văd celelalte teste: codul construit pentru producție, proxy-ul `/api` din nginx, drumul complet al datelor.

**Playwright** pornește browserul și îl comandă din test: `page.goto('/login')`, `page.getByLabel('Parola').fill(...)`, `page.getByRole('button', { name: '...' }).click()`, apoi `await expect(...).toBeVisible()`. Verificările lui **așteaptă** (implicit, până la 5 secunde) ca pagina să ajungă în starea cerută: răspunsurile serverului sosesc oricum după un timp.

Testele E2E sunt lente (aplicația trebuie construită și pornită), deci scriem puține, pentru drumurile cele mai importante.

### În proiect

`baza-si-teste/e2e/` este un proiect npm **separat**, în afara workspace-urilor (`api`, `web`, `shared`): Playwright și browserele lui nu au ce căuta în pachetele aplicației. Se instalează din folderul lui:

```powershell
cd baza-si-teste/e2e
npm install
npx playwright install chromium
```

`npm install` a adus `@playwright/test` 1.66 (`added 3 packages`). `npx playwright install chromium` descarcă browserul folosit de teste. Fără descărcare, testele pot folosi Chrome sau Edge instalat pe calculator: `$env:E2E_BROWSER = 'chrome'` (sau `'msedge'`).

- `baza-si-teste/e2e/docker-compose.e2e.yml`: toată aplicația (ca în capitolul 13), cu o bază de date **nouă**, ținută în memorie, și imagini cu nume proprii (`estudent-app-e2e-*`), pe portul 8089: testele pot adăuga note, iar baza de lucru rămâne neatinsă;
- `baza-si-teste/e2e/global-setup.ts` pornește aplicația înaintea testelor (`docker compose ... up -d --build --wait`), iar `baza-si-teste/e2e/global-teardown.ts` o oprește la final;
- `baza-si-teste/e2e/playwright.config.ts`: adresa aplicației, testele pe rând (aceeași bază de date), captura de ecran și „urma” (*trace*) la un test căzut.

`baza-si-teste/e2e/tests/aplicatia.spec.ts`:

```ts
// Autentificarea prin formular: campurile se gasesc dupa eticheta lor (getByLabel),
// butonul dupa rolul si textul lui (getByRole), exact cum le vede un utilizator.
async function autentificare(page: Page, utilizator: string): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Nume de utilizator').fill(utilizator)
  await page.getByLabel('Parola').fill('estudent2026') // parola conturilor de laborator
  await page.getByRole('button', { name: 'Intră în aplicație' }).click()
  await expect(page.getByRole('button', { name: 'Ieșire' })).toBeVisible()
}

test('secretariatul se autentifica si cauta un student in lista', async ({ page }) => {
  await autentificare(page, 'secretariat')
  // getByRole('navigation'): legatura din meniu (pe pagina de start mai este una, pe card)
  await page.getByRole('navigation').getByRole('link', { name: 'Studenți' }).click()
  await expect(page).toHaveURL('/studenti')
  await page.getByLabel('Caută după nume sau prenume').fill('andrie')
  await page.getByRole('button', { name: 'Caută', exact: true }).click()
  await expect(page.getByRole('link', { name: /Andrieș/ })).toBeVisible()
})

test('profesorul da o nota in catalog', async ({ page }) => {
  await autentificare(page, 'profesor')
  await page.goto('/catalog')
  // /^Grupa/: eticheta unei liste de selectie contine si optiunea aleasa ("Grupa Alegeți grupa")
  await page.getByLabel(/^Anul universitar/).selectOption({ label: '2026-2027' })
  await page.getByLabel(/^Grupa/).selectOption({ label: '6403' })
  await page.getByLabel(/^Disciplina/).selectOption({ label: 'SAD1 – Sisteme de achiziție a datelor I (sem. 1)' })
  await page.getByLabel('Nota Moisă Cristina').fill('9')
  await page.getByLabel('Data examenului').fill('2027-01-25')
  await page.getByRole('button', { name: 'Salvează notele (1)' }).click()
  await expect(page.getByRole('status')).toHaveText('Salvat: 1 note adăugate, 0 modificate, 0 șterse.')
})
```

Fiecare test pornește cu un browser „curat” (fără sesiune), deci se autentifică singur, prin formular. Al doilea test parcurge drumul din capitolul 7: listele dependente, nota, data, salvarea și mesajul serverului.

Prima variantă a primului test căuta legătura doar cu `page.getByRole('link', { name: 'Studenți' })` și a picat:

```text
Error: locator.click: Error: strict mode violation: getByRole('link', { name: 'Studenți' }) resolved to 2 elements:
    1) <a class="" href="/studenti" data-discover="true">Studenți</a> aka getByRole('navigation').getByRole('link', { name: 'Studenți' })
    2) <a href="/studenti" data-discover="true">Studenți</a> aka getByRole('heading', { name: 'Studenți' }).getByRole('link')
```

Pe pagina de start sunt **două** legături „Studenți”: în meniu și pe cardul paginii. Playwright refuză să aleagă una la întâmplare (*strict mode*) și propune chiar locatorii care le deosebesc. Am ales legătura din meniu: `getByRole('navigation')` (elementul `<nav>` din `Layout`), apoi legătura din el.

### Rezultat

Din rădăcina proiectului, cu Docker pornit (prima rulare construiește imaginile, câteva minute):

```powershell
node baza-si-teste/tests/ruleaza.mjs --e2e
```

```text
Pornesc baza de test (estudent-app-test, creata din baza-si-teste/sql/)...
Aplicatia api/:
  [OK]   npm test
         Test Files  2 passed (2)
         Tests  4 passed (4)
         Test Files  3 passed (3)
         Tests  5 passed (5)
Aplicatia web/:
  [OK]   npm test
         Test Files  1 passed (1)
         Tests  2 passed (2)
Testele end-to-end (baza-si-teste/e2e/):
  [OK]   npm test
         2 passed (48.2s)
TOATE TESTELE AU TRECUT.
```

Rezultatul este de la a doua rulare, cu imaginile deja construite: cele două teste E2E au durat 48 de secunde, cu pornirea aplicației. La prima rulare, construirea imaginilor a mai durat câteva minute.

Un test căzut lasă în `baza-si-teste/e2e/playwright-report/` un raport HTML (`npm run raport`, din `baza-si-teste/e2e/`) cu pașii, captura de ecran și „urma” testului.

## 14.11 Integrarea continuă: GitHub Actions

### Teorie

**Integrarea continuă** (*continuous integration*, CI) înseamnă că testele rulează automat, pe un calculator din afară, la fiecare schimbare trimisă în repository. Așa, o greșeală se vede imediat, chiar dacă cine a făcut schimbarea a uitat să ruleze testele. GitHub oferă serviciul **GitHub Actions**: un fișier YAML din `.github/workflows/` spune când și ce se rulează.

### În proiect

`.github/workflows/teste.yml`:

```yaml
# Capitolul 14: la fiecare push pe main, GitHub ruleaza testele aplicatiei
# pe un calculator Linux cu Docker si Node.js: acelasi script ca pe Windows.
name: Teste

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  teste:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "24"
      - name: Testele (api, web)
        run: node baza-si-teste/tests/ruleaza.mjs
```

`on` spune când: la fiecare push pe ramura `main` și, la cerere, din pagina Actions (`workflow_dispatch`). Pașii: descarcă codul, instalează Node.js 24 și rulează **același** script ca pe calculatorul vostru. Variabila `CI`, setată de GitHub, face scriptul să instaleze pachetele cu `npm ci`. Testele E2E nu rulează aici: durează câteva minute.

### Rezultat

În repository-ul de pe GitHub, fila **Actions** arată fiecare rulare a workflow-ului „Teste”, cu un semn verde (au trecut) sau roșu (a picat ceva) și ieșirea fiecărui pas.

## Rulează și verifică

Din folderul proiectului, cu Docker pornit:

```powershell
npm install
node baza-si-teste/tests/ruleaza.mjs
```

1. Toate testele trec (rezultatul din 14.4): 4 unitare și 5 de API în `api/`, 2 de componentă în `web/`.
2. Faceți un test să pice: schimbați în `average.spec.ts` valoarea așteptată în `9.45` (14.5), rulați `npm run test:unit -w api` și citiți mesajul; apoi puneți valoarea la loc.
3. Testele E2E: `cd baza-si-teste/e2e; npm install; npx playwright install chromium`, apoi, din rădăcină, `node baza-si-teste/tests/ruleaza.mjs --e2e` (rezultatul din 14.10).
Securitatea, de mână, cu aplicația pornită (`npm run start:dev -w api`, `npm run dev -w web`):

4. `curl.exe -i localhost:3000/api/stare`: antetele de securitate (14.1).
5. Șase autentificări greșite la rând pentru `profesor`, în pagina de autentificare: al șaselea răspuns, chiar cu parola corectă, este `429` (14.2). Contul `secretariat` intră în continuare.
6. Pe fișa unui student neconfirmat, „Retrimite mailul” de 4 ori (așteptând pauza de 60 de secunde sau cu `curl.exe`): a patra cerere primește `429` (14.3). Alt student primește mailul în continuare.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| cererea rămâne „agățată”, fără răspuns | middleware-ul nu apelează `next()` |
| antetele de securitate lipsesc pe unele rute | middleware-ul este înregistrat doar pentru unele rute în `forRoutes(...)` |
| în Docker, toți utilizatorii primesc `429` deodată | lipsește `trust proxy`: `req.ip` este adresa nginx, aceeași pentru toți |
| „Retrimite mailul” primește mesajul limitei de autentificare | garda nu rescrie `getErrorMessage`, deci folosește `errorMessage` din `ThrottlerModule` |
| `Nu pot porni baza de test. Este pornit Docker? Este liber portul 55440?` | Docker Desktop nu este pornit, sau portul 55440 este ocupat (alt port: `$env:TEST_DB_PORT = '55441'`) |
| testele de API pică la conectarea la bază, iar cele unitare trec | testele de API au fost rulate fără baza de test (`npm test -w api` direct): folosiți `node baza-si-teste/tests/ruleaza.mjs` sau porniți baza ca în 14.7 |
| un test cu `async` trece mereu, chiar cu o valoare greșită | lipsește `await` în fața lui `expect(...).rejects` sau a cererii Supertest: testul se termină înainte de verificare |
| `TestingLibraryElementError: Found multiple elements with the text of: Nota Hogaș Ionel` în al doilea test de componentă | pagina simulată nu este golită între teste: lipsește `afterEach(cleanup)` |
| Playwright: `Executable doesn't exist at ...` | browserul Playwright nu este descărcat: `npx playwright install chromium`, sau folosiți browserul instalat, `$env:E2E_BROWSER = 'chrome'` |
| Playwright: `strict mode violation: ... resolved to 2 elements` | locatorul se potrivește cu mai multe elemente: restrângeți-l la o parte a paginii (`getByRole('navigation').getByRole(...)`), ca în 14.10 |
| testele E2E găsesc portul 8089 ocupat | rulează alt program pe 8089: alegeți alt port, `$env:E2E_PORT = '8090'` |
| după încercări repetate, autentificarea răspunde `429` | limita din 14.2: așteptați un minut sau reporniți serverul |

## Lucrează singur

Pornind de la `etapa-14`, scrieți câte un test pentru:

1. funcția `earnedCredits` din `api/src/students/average.ts`: o disciplină cu nota 4 nu aduce credite, una cu nota 7 aduce (test unitar, în `average.spec.ts`);
2. regula din capitolul 10 „profesorul vede studenții, dar nu îi modifică”: `GET /api/studenti/8` cu tokenul profesorului dă `200`, iar `PATCH /api/studenti/8` dă `403` (test de API, în `api/test/`);
3. „Situația mea”: studentul `ioana.andries` se autentifică și vede pagina cu situația lui (test E2E, în `baza-si-teste/e2e/tests/`).
4. limita pentru „Retrimite mailul” (14.3): cu serviciul de mail fals (14.7), a patra cerere pentru același student primește `429`, iar `FakeMailService` a primit doar 3 mesaje (test de API, în `api/test/`);
5. antetele de securitate (14.1): un răspuns `401` (`GET /api/studenti` fără token) are `X-Content-Type-Options: nosniff` și nu are `X-Powered-By` (test de API; Supertest: `.expect('X-Content-Type-Options', 'nosniff')`, `r.headers['x-powered-by']`).

Verificați fiecare test rulându-l, apoi faceți-l să pice o dată (schimbați valoarea așteptată), ca să vă convingeți că verifică ceva.

Un exercițiu fără test, pentru middleware: scrieți un middleware de **jurnal**, care scrie în consolă **toate** cererile, cu codul răspunsului, inclusiv cele refuzate cu `401` (indiciu: `res.on('finish', ...)`). Apoi scrieți același jurnal ca interceptor (`NestInterceptor`, înregistrat cu `app.useGlobalInterceptors`) și comparați, pornind aplicația și făcând câteva cereri: ce cereri lipsesc din jurnalul interceptorului?

## Întrebări de verificare

1. Ce diferență este între un middleware, o gardă și un interceptor? În ce ordine rulează?
2. De ce apar antetele de securitate și pe un răspuns `401`?
3. De ce limita pentru „Retrimite mailul” are drept cheie studentul și nu adresa sau utilizatorul?
4. Ce face `app.set('trust proxy', ...)` și de ce nu avem încredere în orice `X-Forwarded-For`?
5. Ce este un test automat și ce aduce în plus față de verificarea de mână?
6. Ce înseamnă piramida testelor? De ce sunt multe teste unitare și puține teste end-to-end?
7. Care este diferența dintre un mock și un fake? Dați câte un exemplu din proiect.
8. De ce a fost ușor să înlocuim `PrismaService` în testul lui `AuthService`?
9. De ce testele de API folosesc o bază de date separată, nouă la fiecare rulare?
10. De ce limita de autentificare are cheia „adresă + nume de utilizator” și nu doar adresa?
11. De ce testul „un student nu vede fișa altui student” verifică și `/api/situatia-mea`?
12. De ce un test nou trebuie făcut, o dată, să pice?

<details>
<summary>Răspunsuri</summary>

1. Middleware-ul rulează primul, pentru orice cerere, și lucrează direct cu cererea și răspunsul (ca în Express). Garda decide dacă cererea are voie să continue (autentificare, roluri). Interceptorul învelește metoda controlerului, cu cod înainte și după ea. Ordinea: middleware, gărzi, interceptoare, pipe-uri, metoda.
2. Middleware-ul rulează înaintea gărzii și pune antetele pe răspuns înainte ca garda să refuze cererea.
3. Resursa apărată este căsuța studentului și limita zilnică a contului Brevo: oricine ar apăsa butonul (doi secretari, un script cu alt token), același student primește cel mult 3 mailuri în 15 minute, iar ceilalți studenți nu sunt afectați.
4. Îi spune lui Express să ia adresa clientului din antetul `X-Forwarded-For`, pus de un proxy (nginx), dar numai pentru cererile venite de la un proxy local sau din rețeaua privată. Antetul îl poate scrie oricine: dacă l-am crede de la orice client, un atacator și-ar schimba „adresa” la fiecare cerere și ar ocoli limita.
5. Un program care pornește o parte a aplicației, îi dă date și verifică rezultatul. Se repetă fără efort, de oricâte ori, prinde regresiile (ce mergea și s-a stricat), dă curaj la schimbări și documentează ce trebuie să facă aplicația.
6. Împărțirea testelor după cât din aplicație pornesc: jos testele unitare (o funcție), la mijloc testele de integrare/API, sus testele E2E (browserul și toată aplicația). Testele unitare sunt rapide și arată exact locul greșelii; testele E2E sunt lente și mai fragile, dar verifică faptul că toate piesele merg împreună, deci păstrăm puține, pentru drumurile importante.
7. Un mock este un obiect simulat căruia testul îi spune ce să întoarcă și pe care îl întreabă cum a fost apelat (`prisma.utilizatori.findUnique`, `jwt.signAsync` din `auth.service.spec.ts`, `onChange` din testul tabelului). Un fake este o implementare simplă, dar funcțională, a aceluiași contract (`FakeMailService`, care ține minte mesajele în loc să le trimită).
8. Datorită injectării dependențelor: `AuthService` nu-și creează singur `PrismaService`, îl primește prin constructor, iar `Test.createTestingModule` îi dă, cu `useValue`, obiectul simulat.
9. Ca testele să nu strice baza de lucru și să nu depindă de ce a rămas de la o rulare anterioară: datele sunt mereu cele din `baza-si-teste/sql/`, deci rezultatele se pot verifica exact.
10. Într-un laborator, toți studenții au aceeași adresă publică: o limită pe adresă i-ar bloca pe toți după câteva autentificări. Cu cheia „adresă + utilizator” este oprit doar cine încearcă parole la un anumit cont.
11. Un test care verifică doar refuzul (`403`) ar trece și dacă studentul n-ar mai avea acces la nimic, de exemplu dacă o schimbare greșită ar bloca toate rutele pentru studenți. Verificând și partea permisă, testul prinde ambele greșeli.
12. Ca să ne convingem că verifică ceva: un test care trece oricum (o verificare uitată, un `await` lipsă) nu prinde nicio greșeală.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-13 etapa-14 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 38 files changed, 2190 insertions(+), 25 deletions(-)
```

Pe scurt:

- `api/`:
  - testele unitare `src/students/average.spec.ts`, `src/auth/auth.service.spec.ts` și configurarea `vitest.config.ts`;
  - testele de API din `test/` (`auth`, `security`, `email-confirmation`), cu `app.ts` (pornirea aplicației în teste) și `fake-mail.service.ts`; configurarea `vitest.config.e2e.ts`;
  - pachetele de test (`vitest`, `@nestjs/testing`, `supertest`, `@types/supertest`) și scripturile `test`, `test:unit`, `test:e2e`, `pretest`;
  - pachetul `@nestjs/throttler`: `ThrottlerModule` în `AuthModule`, `src/auth/sign-in-throttler.guard.ts` pe ruta de autentificare, `src/email-confirmation/resend-throttler.guard.ts` pe „Retrimite mailul”; `trust proxy` în `main.ts`;
  - middleware-ul `src/common/security-headers.middleware.ts`, înregistrat în `AppModule`;
- `web/`: pachetele de test, blocul `test` din `vite.config.ts`, scriptul `test` și testul `test/grades-table.test.tsx`;
- `baza-si-teste/e2e/`: proiectul separat cu testele Playwright și `docker-compose.e2e.yml`;
- `baza-si-teste/tests/`: baza de test (`docker-compose.test.yml`) și scriptul `ruleaza.mjs`;
- `.github/workflows/teste.yml`: testele la fiecare push pe `main`;
- `README.md`: secțiunea „Testele”.
