# 14. Securitate și testarea end-to-end

## Obiectivul etapei

Aplicația este completă și pornește cu o comandă. În ultimul capitol o facem **mai greu de atacat** și verificăm că **merge cap-coadă, în browser**, cum o folosește un om. Pe server învățăm **middleware**-ul (cu antetele de securitate) și **limitarea încercărilor de autentificare** cu pachetul oficial `@nestjs/throttler`. În interfață scriem **teste end-to-end** cu **Playwright**: un browser adevărat parcurge scenariul complet, de la studentul nou la nota din fișă, și verifică **accesibilitatea** paginilor.

## Ce trebuie să știi dinainte

- [Capitolul 9](09-autentificare.md): autentificarea, tokenul păstrat în `localStorage`.
- [Capitolul 12](12-import-export.md): drumul unei cereri prin Nest (gărzi, interceptoare, pipe-uri); interceptorul care nu vede cererile refuzate de gărzi.
- [Capitolul 13](13-docker.md): aplicația din Docker, `docker compose up --wait`.
- Testele interfeței din capitolele anterioare: `getByLabelText`, `getByRole`.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - scrii un middleware care pune antetele de securitate pe orice răspuns al API-ului;
> - limitezi încercările de autentificare: 5 pe minut pentru același cont, de la aceeași adresă, apoi `429`;
> - scrii teste end-to-end cu Playwright, pe toată aplicația pornită din Docker;
> - refolosești sesiunea autentificată între teste (`storageState`);
> - verifici automat accesibilitatea paginilor (axe-core) și repari formularul studentului.

## 14.1 Middleware: antetele de securitate

### Teorie

Un **middleware** este o funcție care primește cererea și răspunsul **înaintea** oricărei alte părți din Nest: înaintea gărzilor, a interceptoarelor și a pipe-urilor. Poate modifica cererea sau răspunsul, poate opri cererea ori o trimite mai departe cu `next()`. Este conceptul din Express, pe care Nest îl folosește dedesubt.

```text
cerere ─► middleware ─► gărzi ─► interceptoare ─► pipe-uri ─► metoda controlerului
          (capitolul 14)  (9, 10)   (12)            (5)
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

Antetele sunt și pe răspunsul `401`: middleware-ul a rulat **înaintea** gărzii, spre deosebire de interceptorul din capitolul 12, care nu a văzut cererea refuzată. `X-Powered-By` lipsește. Testul `api/test/security.e2e-spec.ts` verifică antetele pe un `200` și pe un `401`.

## 14.2 Limitarea încercărilor de autentificare: `@nestjs/throttler`

### Teorie

Cine nu știe parola poate încerca mii de parole pe minut (atac prin **forță brută**). Parolele scurte sau des folosite cad repede. Apărarea este **limitarea ratei** (*rate limiting*): după un număr de încercări într-un interval, serverul refuză cererile cu **`429 Too Many Requests`**. Antetul `Retry-After` spune după câte secunde se poate reîncerca.

Limita se numără după o **cheie**. Cheia obișnuită este adresa IP a clientului. Într-un laborator însă, toți studenții ies pe internet cu **aceeași** adresă (prin NAT), deci o limită de 5 pe adresă i-ar bloca pe toți după primele 5 autentificări de la începutul orei. Folosim cheia **adresă + nume de utilizator**: cine încearcă parole la un cont este oprit, iar colegii lui intră în continuare.

Pachetul oficial **`@nestjs/throttler`** are garda `ThrottlerGuard` și modulul `ThrottlerModule`, cu limitele. Cheia o dă metoda `getTracker` a gărzii, pe care o putem rescrie într-o clasă derivată.

### În proiect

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

## 14.3 Testele end-to-end cu Playwright

### Teorie

Testele de până acum verifică **părți** ale aplicației:

- testele unitare: o funcție sau o clasă, cu dependențele înlocuite de mock-uri;
- testele e2e ale API-ului (Supertest): serverul și baza de date, fără browser;
- testele interfeței (Testing Library, jsdom): componentele, cu un `fetch` simulat.

Niciunul nu verifică **totul împreună**: browserul adevărat, nginx, serverul, baza de date. Un test **end-to-end** (E2E, „cap-coadă”) face exact asta: deschide aplicația într-un browser și o folosește ca un om, prin clicuri și tastare. Este cel mai convingător test, dar și cel mai lent și mai fragil. De aceea scriem **puține** teste E2E, pentru drumurile importante, și **multe** teste mici, rapide. E „piramida testelor”:

```text
            ▲  E2E (Playwright): 15 teste, ~1,5 minute, toată aplicația
           ▲▲▲  API e2e (Supertest): 63 de teste, serverul și baza de date
        ▲▲▲▲▲▲▲  unitare + interfață (Vitest): 93 de teste, câteva secunde
```

**Playwright** controlează Chromium, Firefox sau WebKit. Un test găsește elementele cu **localizatori** (*locators*), de preferat după ce vede utilizatorul: `getByRole('button', { name: 'Salvează' })`, `getByLabel('Parola')`. `expect(...)` **așteaptă** singur (implicit, până la 5 secunde) ca o condiție să devină adevărată: pagina se încarcă, serverul răspunde, iar testul nu are nevoie de pauze puse de mână.

### În proiect

Testele sunt într-un proiect separat, `e2e/`, cu pachetele `@playwright/test` și `@axe-core/playwright`:

```text
e2e/
  docker-compose.e2e.yml     toată aplicația, cu o bază de date NOUĂ, în memorie (portul 8089)
  global-setup.ts            docker compose up -d --build --wait, înaintea testelor
  global-teardown.ts         docker compose down -v, după teste
  playwright.config.ts
  tests/
    ajutoare.ts              autentificare(), paginaCa(), iesire()
    autentificare.setup.ts   autentificarea, o singură dată pentru fiecare rol
    autentificare.spec.ts    pagina protejată, parola greșită, limita 429, rolul student
    scenariu.spec.ts         studentul nou -> înscriere -> notă -> fișă
    accesibilitate.spec.ts   axe-core pe 7 pagini
```

Aplicația testată este cea din capitolul 13, construită pentru producție, dar cu **baza ei**: testele adaugă studenți și note fără să atingă baza de lucru și fără să depindă de ce a rămas de la rularea anterioară.

Scenariul (`e2e/tests/scenariu.spec.ts`) are patru pași, care depind unul de altul. `test.describe.serial` îi rulează în ordine și îi oprește pe ceilalți dacă unul cade:

```ts
test('profesorul ii da nota 9 la SAD1', async ({ browser }) => {
  const page = await paginaCa(browser, 'profesor')
  await page.goto('/catalog')
  await page.getByLabel(/^Anul universitar/).selectOption({ label: '2026-2027' })
  await page.getByLabel(/^Grupa/).selectOption({ label: '6403' })
  await page.getByLabel(/^Disciplina/).selectOption({ label: 'SAD1 – Sisteme de achiziție a datelor I (sem. 1)' })
  await page.getByLabel(`Nota ${NUME} ${PRENUME}`).fill('9')
  await page.getByLabel('Data examenului').fill('2027-01-25')
  await page.getByRole('button', { name: 'Salvează notele (1)' }).click()
  await expect(page.getByRole('status')).toHaveText('Salvat: 1 note adăugate, 0 modificate, 0 șterse.')
})
```

**Sesiunea salvată.** Prima rulare a testelor a avut 3 teste căzute, toate cu aceeași cauză: fiecare test se autentifica prin formular. Testele de accesibilitate se autentificau ca `secretariat` de 6 ori într-un minut, iar a șasea autentificare a primit `429`, adică limita din 14.2, chiar dacă parola era corectă:

![Raportul primei rulări: 3 teste căzute](img/14-raport-e2e-esec.png)

Soluția, recomandată de Playwright: proiectul `setup` (`autentificare.setup.ts`) se autentifică **o singură dată** pentru fiecare rol și salvează starea browserului (cookie-urile și `localStorage`, unde interfața ține tokenul) într-un fișier:

```ts
for (const rol of ['secretariat', 'profesor'] satisfies Rol[]) {
  setup(`autentificare: ${rol}`, async ({ page }) => {
    await autentificare(page, rol)
    await page.context().storageState({ path: fisierSesiune(rol) })
  })
}
```

Testele pornesc din starea salvată: `test.use({ storageState: '.auth/secretariat.json' })` pentru un fișier întreg, sau `browser.newContext({ storageState })` în `paginaCa`, câte un **context** de browser pentru fiecare rol, ca doi utilizatori pe două calculatoare. În `playwright.config.ts`, proiectul testelor are `dependencies: ['setup']`. Fișierele `.auth/` conțin tokenuri, deci sunt în `e2e/.gitignore`.

> [!TIP]
> La un test căzut, Playwright păstrează o captură de ecran și o „urmă” (*trace*), cu fiecare pas, pagina de la acel moment și cererile de rețea: `npx playwright show-trace test-results/.../trace.zip`. Raportul HTML (`npm run raport`) le arată pe toate.

### Rezultat

```text
> cd e2e; $env:E2E_BROWSER = 'chrome'; npm test
...
  17 passed (1.7m)
```

![Raportul testelor E2E: 17 trecute](img/14-raport-e2e.png)

17 = cele 2 autentificări din `setup` + 15 teste. Prima rulare construiește imaginile Docker (câteva minute); următoarele refolosesc cache-ul și durează sub două minute.

## 14.4 Accesibilitatea formularelor

### Teorie

O aplicație **accesibilă** poate fi folosită și de cine nu vede ecranul (cu un **cititor de ecran**, care citește pagina cu voce tare), de cine nu folosește mouse-ul (doar tastatura), de cine vede slab (contrastul culorilor). Regulile sunt adunate în standardul **WCAG** (Web Content Accessibility Guidelines).

Pentru formulare, cel mai important este **numele accesibil** al fiecărui câmp: textul pe care îl citește cititorul de ecran. El vine din eticheta legată de câmp (`<label>` care conține câmpul, sau `<label htmlFor>` cu `id`), din `aria-label` sau din `aria-labelledby`. Un câmp fără nume accesibil este citit doar „câmp de editare”, fără să spună pentru ce.

Localizatorii buni din teste (`getByLabel`, `getByRole(..., { name })`) folosesc **exact** numele accesibil. Un formular ușor de testat așa este, de obicei, și accesibil.

**axe-core** este o bibliotecă care verifică automat o pagină după regulile WCAG: etichete, contrast, roluri, limba paginii. Nu găsește toate problemele (nu poate judeca dacă un text este clar), dar le prinde pe cele frecvente, la fiecare rulare.

### În proiect

Testul `e2e/tests/accesibilitate.spec.ts` rulează axe pe pagina de autentificare și pe 6 pagini ale secretariatului, după regulile WCAG 2.1 nivel A și AA:

```ts
const rezultat = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
expect(rezultat.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([])
```

axe nu a găsit probleme, pentru că etichetele există din capitolul 5. Scenariul E2E a găsit însă una: `getByLabel('Nume')` se potrivea cu **două** câmpuri. Etichetele erau „Nume \*” și „Prenume \*”: steluța făcea parte din numele accesibil (un cititor de ecran spune „Nume steluță”), iar „Prenume” conține „nume”. Corectura, în `web/src/components/StudentForm.tsx`:

```tsx
<label>
  <span>
    Nume <span aria-hidden="true">*</span>
  </span>
  <input name="nume_student" value={values.nume_student} onChange={onChange} required />
</label>
```

- `aria-hidden="true"`: steluța se vede, dar nu intră în numele accesibil, care devine „Nume”;
- `required`: cititorul de ecran spune „obligatoriu”. Formularul are `noValidate` (capitolul 5), deci browserul nu-l blochează: regulile rămân pe server.

Testul scenariului folosește numele exact: `getByRole('textbox', { name: 'Nume', exact: true })`. Testul unitar nou din `web/test/student-form.test.tsx` verifică numele și atributul `required`.

Un ultim detaliu, întâlnit la listele de selecție: numele accesibil al unui `<select>` aflat **în** `<label>` conține și opțiunea aleasă („Grupa Alegeți grupa”), iar „Disciplina Alegeți întâi grupa” conține și el cuvântul „grupa”. De aceea scenariul caută `getByLabel(/^Grupa/)`: numele care **încep** cu „Grupa”.

Și mesajele contează: erorile au `role="alert"`, iar confirmările `role="status"` (din capitolele 5–8). Cititorul de ecran le anunță imediat ce apar, fără ca utilizatorul să caute prin pagină. Testele E2E le găsesc la fel: `page.getByRole('alert')`.

### Rezultat

Toate cele 7 teste de accesibilitate trec (0 probleme găsite de axe), iar testul unitar al formularului:

```ts
const nume = screen.getByRole('textbox', { name: 'Nume' }) as HTMLInputElement
expect(nume.required).toBe(true)
```

Toate testele cursului, la sfârșit:

```text
> node tests/ruleaza.mjs --e2e
...
Aplicatia api/:
  [OK]   npm test
         Test Files  12 passed (12)
         Tests  32 passed (32)
         Test Files  13 passed (13)
         Tests  63 passed (63)
Aplicatia web/:
  [OK]   npm test
         Test Files  14 passed (14)
         Tests  61 passed (61)
Testele end-to-end (e2e/):
  [OK]   npm test
         17 passed (1.6m)
TOATE TESTELE AU TRECUT.
```

## Testează

```powershell
node tests/ruleaza.mjs --e2e
```

sau doar testele E2E:

```powershell
cd e2e
npm install
npx playwright install chromium
npm test
npm run raport
```

`npx playwright install chromium` descarcă o dată browserul folosit de Playwright. Pe Windows se poate folosi Edge-ul instalat, fără descărcare: `$env:E2E_BROWSER = 'msedge'; npm test`. Cu `$env:E2E_PASTREAZA = '1'`, aplicația din Docker rămâne pornită după teste (http://localhost:8089), pentru cercetarea unui test căzut; se oprește cu `docker compose -f docker-compose.e2e.yml down -v`.

Încercați și:

1. `curl -i localhost:3000/api/stare` (cu `npm run start:dev`): antetele de securitate.
2. Șase autentificări greșite la rând, în pagina de autentificare: al șaselea răspuns este `429`. Un alt cont intră în continuare.
3. `npx playwright test --ui`: interfața grafică a lui Playwright, în care urmăriți fiecare pas al scenariului.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| cererea rămâne „agățată”, fără răspuns | middleware-ul nu apelează `next()` |
| antetele de securitate lipsesc pe unele rute | middleware-ul este înregistrat doar pentru unele rute în `forRoutes(...)` |
| în Docker, toți utilizatorii primesc `429` deodată | lipsește `trust proxy`: `req.ip` este adresa nginx, aceeași pentru toți |
| testele E2E primesc `429` la autentificare | fiecare test se autentifică din nou; sesiunea se salvează o dată (`storageState`) |
| `strict mode violation: getByLabel('Nume') resolved to 2 elements` | căutarea după etichetă este după o parte din text, fără litere mari; `{ exact: true }` sau o expresie regulată `/^Nume/` |
| `Executable doesn't exist ... chromium` | browserul Playwright nu este instalat: `npx playwright install chromium` sau `E2E_BROWSER=msedge` |
| scenariul trece o dată și apoi cade (matricolul există deja) | testele E2E rulează pe o bază păstrată între rulări; aici baza este nouă la fiecare rulare (`tmpfs`, `down -v`) |
| un test E2E cade doar uneori | testul așteaptă cu pauze fixe (`waitForTimeout`) în loc de `expect(...)`, care așteaptă condiția |

## Lucrează singur

Acesta este ultimul capitol: nu mai există o etichetă următoare cu soluția. Verificați exercițiile cu teste scrise de voi.

1. Scrieți un middleware de **jurnal**, care scrie în consolă **toate** cererile, cu codul răspunsului, inclusiv cele refuzate cu `401` (indiciu: `res.on('finish', ...)`). Comparați cu interceptorul din capitolul 12.
2. Adăugați un test E2E pentru importul CSV (capitolul 12): secretariatul importă `docs/exemple/studenti-noi.csv` (`page.getByLabel('Fișierul CSV').setInputFiles(...)`), apoi cei trei studenți apar în lista studenților.
3. Adăugați testelor de accesibilitate paginile profesorului și ale studentului, cu sesiunile lor salvate. Pentru student, adăugați `ioana.andries` în `autentificare.setup.ts`.

## Întrebări de verificare

1. Ce diferență este între un middleware, o gardă și un interceptor? În ce ordine rulează?
2. De ce apar antetele de securitate și pe un răspuns `401`?
3. De ce limita de autentificare are cheia „adresă + nume de utilizator” și nu doar adresa?
4. Ce face `app.set('trust proxy', ...)` și de ce nu avem încredere în orice `X-Forwarded-For`?
5. Ce verifică un test E2E și testele celelalte nu?
6. De ce rulează testele E2E pe o bază de date separată, nouă la fiecare rulare?
7. Ce este `storageState` și ce problemă a rezolvat aici?
8. Ce este numele accesibil al unui câmp și cum l-a schimbat `aria-hidden` la „Nume \*”?

<details>
<summary>Răspunsuri</summary>

1. Middleware-ul rulează primul, pentru orice cerere, și lucrează direct cu cererea și răspunsul (ca în Express). Garda decide dacă cererea are voie să continue (autentificare, roluri). Interceptorul învelește metoda controlerului, cu cod înainte și după ea. Ordinea: middleware, gărzi, interceptoare, pipe-uri, metoda.
2. Middleware-ul rulează înaintea gărzii și pune antetele pe răspuns înainte ca garda să refuze cererea.
3. Într-un laborator, toți studenții au aceeași adresă publică. O limită pe adresă i-ar bloca pe toți după câteva autentificări. Cu cheia „adresă + utilizator”, este oprit doar cine încearcă parole la un anumit cont.
4. Îi spune lui Express să ia adresa clientului din antetul `X-Forwarded-For`, pus de un proxy (nginx), dar numai pentru cererile venite de la un proxy local sau din rețeaua privată. Antetul îl poate scrie oricine: dacă l-am crede de la orice client, un atacator și-ar schimba „adresa” la fiecare cerere și ar ocoli limita.
5. Că toate părțile merg împreună, ca la un utilizator adevărat: browserul, codul construit pentru producție, nginx (inclusiv proxy-ul `/api` și `try_files`), serverul, baza de date și drumul complet al datelor între roluri.
6. Ca testele să nu strice baza de lucru și să nu depindă de ce a rămas de la o rulare anterioară: un student adăugat ieri ar face ca testul de azi să primească „Există deja un student cu acest număr matricol”.
7. Starea salvată a browserului (cookie-uri, `localStorage`), scrisă într-un fișier și refolosită de alte teste. Interfața ține tokenul în `localStorage`, deci testele pornesc deja autentificate. Autentificarea făcută în fiecare test depășea limita de 5 pe minut pentru același cont.
8. Textul prin care cititorul de ecran (și `getByRole`/`getByLabel`) identifică un câmp, calculat din eticheta lui. Cu steluța în etichetă, numele era „Nume \*”; cu `aria-hidden="true"` pe steluță, numele este „Nume”, iar `required` adaugă informația „obligatoriu”.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-13 etapa-14 --stat
```

- `api/`:
  - `src/common/security-headers.middleware.ts`, înregistrat în `AppModule` (`NestModule`, `configure`);
  - pachetul `@nestjs/throttler`, `ThrottlerModule` în `AuthModule`, `src/auth/sign-in-throttler.guard.ts`, pus pe ruta de autentificare; `trust proxy` în `main.ts`;
  - testul `test/security.e2e-spec.ts`;
- `web/`: steluța ascunsă și `required` în `StudentForm.tsx`; testul de accesibilitate din `student-form.test.tsx`;
- `e2e/`: proiectul nou cu testele Playwright și `docker-compose.e2e.yml`;
- `tests/ruleaza.mjs`: opțiunea `--e2e`; `tests/structura/14_securitate-e2e.test.mjs`; README; capturile `docs/img/14-*.png`.
