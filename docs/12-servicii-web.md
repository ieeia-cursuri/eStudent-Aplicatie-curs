# 12. Servicii web: confirmarea adresei de email

## Obiectivul etapei

Până acum, serverul nostru a vorbit doar cu browserul și cu baza de date. Multe aplicații folosesc însă și **servicii web** ale altor firme: plăți, hărți, trimiterea de mailuri. În acest capitol, serverul eStudent trimite unui student nou un **mail de confirmare a adresei de email**, prin serviciul web **Brevo**. Învățăm ce este un serviciu web și cum se folosește: documentația, **cheia API**, limitele, codurile de eroare, timpul de așteptare. Pe server învățăm **providerii personalizați** din NestJS (o clasă abstractă ca token de injectare), care permit înlocuirea ușoară a unei implementări cu alta. În interfață învățăm o pagină care lucrează cu **parametrii din adresă** (`/confirmare-email?token=...`) și un **temporizator** cu `useEffect`.

## Ce trebuie să știi dinainte

- [Capitolul 2](02-structura-facultatii.md): serviciile NestJS și injectarea dependențelor (*dependency injection*).
- [Capitolul 3](03-lista-studentilor.md): `useSearchParams`.
- [Capitolul 6](06-stergere-erori-documentatie.md): TanStack Query (`useQuery`, `useMutation`), mesajele de eroare ale serverului.
- [Capitolul 8](08-inscrieri.md): tranzacțiile (`$transaction`).
- [Capitolul 9](09-autentificare.md): `@Public()`, hash-urile.
- Tema din [capitolul 11](11-rapoarte.md): contul Brevo, creat din timp (nu este obligatoriu: aplicația merge și fără el).

> [!IMPORTANT]
> **Obiectivele lucrării**
> - explici ce este un serviciu web, un API REST și o cheie API;
> - trimiți un mail prin API-ul Brevo cu `fetch`: antetul `api-key`, corpul JSON, timpul de așteptare, codurile de eroare;
> - păstrezi cheia ca secret (`api/.env`), iar aplicația merge și fără ea (linkul apare în consolă);
> - înregistrezi un provider personalizat: clasa abstractă `MailService`, cu implementările `BrevoMailService` și `ConsoleMailService`;
> - creezi linkuri de confirmare sigure: token aleator, doar amprenta lui în baza de date, 24 de ore, o singură folosire;
> - construiești pagina `/confirmare-email` și butonul „Retrimite mailul”, cu o pauză între trimiteri.

## 12.1 Ce este un serviciu web

### Teorie

Un **serviciu web** este un program de pe alt server, pe care aplicația noastră îl folosește prin **HTTP**, exact cum browserul folosește serverul nostru: trimite o cerere (metoda, adresa, antetele, un corp JSON) și primește un răspuns (codul de stare și JSON). Când adresele și metodele urmează regulile pe care le folosim și noi (resurse, `GET` pentru citire, `POST` pentru creare, coduri HTTP), spunem că serviciul are un **API REST** (*Application Programming Interface*, interfața prin care un program folosește alt program).

Pentru un serviciu web nu instalăm nimic: citim **documentația** furnizorului, care spune:

- adresa (*endpoint*-ul) și metoda;
- cum ne identificăm (de obicei, cu o **cheie API**);
- ce câmpuri are corpul cererii și ce conține răspunsul;
- codurile de eroare și **limitele** (câte cereri, câte mailuri pe zi).

Un mail se poate trimite și direct prin protocolul **SMTP**, pe care îl folosesc programele de email (Outlook, Thunderbird). Dar SMTP cere un server de mail configurat cu grijă, altfel mailurile ajung ca spam. Un serviciu ca **Brevo** are deja servere de mail cu reputație bună. Noi îi trimitem doar o cerere HTTP, ca oricărui API, iar el se ocupă de livrare.

```text
browser ──HTTP──► serverul eStudent ──HTTP (API REST)──► Brevo ──SMTP──► căsuța studentului
                        │
                        └──► baza de date
```

### În proiect

Din documentația Brevo (https://developers.brevo.com/reference/sendtransacemail), un mail „tranzacțional” (trimis unei singure persoane, ca urmare a unei acțiuni: confirmare, resetarea parolei) se trimite așa:

| | |
|---|---|
| metoda și adresa | `POST https://api.brevo.com/v3/smtp/email` |
| autentificarea | antetul `api-key: xkeysib-...` |
| corpul (JSON) | `sender` (`name`, `email`), `to` (listă de `{ email, name }`), `subject`, `htmlContent` |
| răspunsul reușit | `201 Created`, cu `{ "messageId": "<...>" }` |

Prima cerere o trimitem cu `curl`, cu o cheie inventată, ca să vedem cum răspunde serviciul.

### Rezultat

```text
PS> curl.exe -i -X POST https://api.brevo.com/v3/smtp/email -H "api-key: xkeysib-cheie-de-proba-invalida" -H "Content-Type: application/json" -d '{\"sender\":{\"name\":\"eStudent\",\"email\":\"nu-raspunde@example.com\"},\"to\":[{\"email\":\"student@example.com\"}],\"subject\":\"Test\",\"textContent\":\"Test\"}'
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"message":"Key not found","code":"unauthorized"}
```

Fără antetul `api-key`:

```text
HTTP/1.1 401 Unauthorized
{"message":"authentication not found in headers","code":"unauthorized"}
```

Serviciul răspunde ca serverul nostru din capitolul 9: `401` și un JSON cu motivul. Brevo folosește câmpurile `code` și `message`; NestJS folosea `statusCode` și `message`. Fiecare furnizor are formatul lui, descris în documentație.

## 12.2 Cheia API: un secret

### Teorie

**Cheia API** este un text lung, generat de furnizor, care spune „cererea vine de la contul X”. Cine o are poate trimite mailuri în numele vostru, deci cheia este un **secret**, ca o parolă:

- nu se scrie în cod, nu intră în Git și nu apare în capturi de ecran;
- se păstrează în `api/.env`, care este în `.gitignore` (capitolul 2); în Git intră doar modelul, `api/.env.example`, cu valoarea goală;
- dacă a ajuns undeva public (un commit, un mesaj), se **revocă** din contul Brevo și se generează una nouă. Ștergerea commit-ului nu ajunge: cheia a fost deja văzută;
- Brevo poate refuza cererile venite de la adrese IP necunoscute, chiar cu o cheie bună (*Authorized IPs*, în setările de securitate ale contului).

Un serviciu gratuit are **limite**. Planul gratuit Brevo permite **300 de mailuri pe zi** și adaugă în mailuri mențiunea „Sent with Brevo” (https://help.brevo.com/hc/en-us/articles/208580669). Pentru un laborator ajunge, dar un buton apăsat în buclă ar consuma limita: de aceea punem o pauză între retrimiteri (12.7).

Pentru încercări fără mailuri reale, Brevo are un **mod sandbox**: în corpul cererii, câmpul `"headers": { "X-Sib-Sandbox": "drop" }`. Brevo verifică cererea și răspunde `201`, dar nu trimite mailul (https://developers.brevo.com/docs/using-sandbox-mode-to-send-an-email).

### În proiect

Cheia se creează în contul Brevo: meniul **SMTP & API** → fila **API keys** → **Generate a new API key** (https://app.brevo.com/settings/keys/api). Cheia se vede **o singură dată**, la generare.

Setările serviciului de mail, în `api/.env.example` (modelul, fără valori secrete):

```ini
# Fara cheie, serverul NU trimite mailuri: scrie linkul de confirmare in consola.
BREVO_API_KEY=
# Expeditorul: o adresa verificata in contul Brevo (Senders)
MAIL_EXPEDITOR=
MAIL_EXPEDITOR_NUME="eStudent"
# 1 = modul sandbox: Brevo verifica cererea, dar nu trimite mailul
BREVO_SANDBOX=0
# Adresa interfetei web, folosita in linkul din mail
APP_URL="http://localhost:5173"
```

Cu cheia voastră, în `api/.env` (nu în `.env.example`!):

```ini
BREVO_API_KEY=xkeysib-...
MAIL_EXPEDITOR=adresa.voastra@exemplu.ro
```

> [!WARNING]
> Nicio cheie API nu se scrie într-o lecție, într-un mesaj sau într-un fișier care intră în Git. Verificați cu `git status` înainte de commit: `api/.env` nu trebuie să apară.

**Fără cheie**, aplicația merge mai departe: în loc să trimită mailul, serverul îl scrie în consolă, cu linkul de confirmare. Așa lucrăm în laborator și pe orice calculator fără cont Brevo.

### Rezultat

Un student nou, adăugat fără cheie Brevo; consola serverului:

```text
WARN [Mail] BREVO_API_KEY lipseste: mailul NU se trimite. Catre maria.popescu@student.exemplu.ro, "Confirmați adresa de email – eStudent":
Bună ziua, Maria Popescu!

Confirmați adresa de email deschizând linkul:
http://localhost:5173/confirmare-email?token=Gs2fmYJpVBEotCVF-qHU-pJ4DqcSD6IFV8J3qw6g2D0

Linkul este valabil 24 de ore și se poate folosi o singură dată.
```

## 12.3 Un contract și mai multe implementări: providerii personalizați

### Teorie

Restul aplicației are nevoie de „ceva care trimite un mail”, nu neapărat de Brevo. Mâine am putea schimba furnizorul, iar pe un calculator fără cont Brevo nu vrem să trimitem nimic. Separăm deci **contractul** (ce face serviciul) de **implementări** (cum o face):

```text
                MailService  (contractul: send(mesaj))
                 /                 \
     BrevoMailService        ConsoleMailService
     (serviciul web)         (fara cheie)
```

Contractul separat face ușoară **înlocuirea implementării**: fără cheie, consola; cu cheie, Brevo; în capitolul 14, testele vor primi un serviciu fals, care doar ține minte mesajele. Restul aplicației nu se schimbă.

Până acum, NestJS crea singur serviciile: `providers: [StudentsService]` înseamnă „când cineva cere un `StudentsService`, fă `new StudentsService(...)`”. Un **provider personalizat** (*custom provider*) spune explicit două lucruri:

- `provide`: **tokenul**, adică ce cere constructorul (aici, clasa `MailService`);
- ce primește: `useValue` (un obiect gata făcut), `useClass` (o clasă) sau `useFactory` (o funcție care construiește obiectul).

### În proiect

Contractul, în `api/src/mail/mail.service.ts`:

```ts
export interface MailMessage {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text: string;
}

export abstract class MailService {
  // Trimite mesajul. Arunca MailDeliveryError daca mailul nu a putut fi trimis.
  abstract send(message: MailMessage): Promise<void>;
}
```

Alegerea implementării, în `api/src/mail/mail.module.ts`:

```ts
export function createMailService(env: NodeJS.ProcessEnv = process.env): MailService {
  const apiKey = env['BREVO_API_KEY']?.trim();
  if (!apiKey) return new ConsoleMailService();
  return new BrevoMailService({
    apiKey,
    senderEmail: env['MAIL_EXPEDITOR'] ?? '',
    senderName: env['MAIL_EXPEDITOR_NUME'] || 'eStudent',
    sandbox: env['BREVO_SANDBOX'] === '1',
    timeoutMs: 10_000,
  });
}

@Global()
@Module({
  providers: [{ provide: MailService, useFactory: () => createMailService() }],
  exports: [MailService],
})
export class MailModule {}
```

`@Global()` face ca `MailService` să poată fi injectat în orice modul, fără să importăm `MailModule` peste tot. Un serviciu îl cere ca pe oricare altul, după tip:

```ts
constructor(
  private readonly prisma: PrismaService,
  private readonly mail: MailService,
) {}
```

> [!NOTE]
> **Observație: de ce nu o `interface` ca token?** O interfață TypeScript există doar la compilare (capitolul 1): în JavaScript-ul care rulează, `MailService` ar dispărea, iar NestJS n-ar avea după ce să caute providerul. O **clasă abstractă** rămâne în JavaScript, deci poate fi token. Alternativa este un token text, `provide: 'MAIL_SERVICE'`, cerut cu `@Inject('MAIL_SERVICE')`, dar un text greșit se descoperă abia la rulare.

> [!NOTE]
> **Observație: clasa abstractă, `extends` și `implements`.** O clasă `abstract` nu se poate crea cu `new MailService()`. Ea descrie metode `abstract`, fără corp, pe care clasele derivate sunt **obligate** să le scrie: dacă `BrevoMailService extends MailService` nu are metoda `send`, compilatorul dă eroare. `implements` (de exemplu `class X implements MailMessage`) cere doar ca o clasă să aibă forma unei interfețe, fără să moștenească nimic. Aici folosim `extends`, ca obiectele să fie și „de tip `MailService`” la rulare (`instanceof`).

> [!NOTE]
> **Observație: polimorfismul.** Codul care apelează `this.mail.send(mesaj)` este același, oricare ar fi obiectul primit. La rulare se execută metoda `send` a obiectului real: cererea HTTP către Brevo sau scrierea în consolă. Un apel, mai multe comportamente: acesta este **polimorfismul**, una dintre ideile de bază ale programării orientate pe obiecte.

### Rezultat

Alegerea se vede la rulare. Fără cheie, `createMailService` întoarce un `ConsoleMailService`: mailul apare în consola serverului (rezultatul din 12.2). Cu o cheie în `api/.env`, întoarce un `BrevoMailService`, iar cererea pleacă la Brevo (rezultatul din 12.4). Codul care trimite mailul este același în ambele cazuri.

## 12.4 Apelul serviciului web: `fetch`, timpul de așteptare, erorile

### Teorie

Un serviciu web este pe alt calculator, deci apelul poate eșua în moduri pe care un apel de funcție nu le are:

| Ce se întâmplă | Cum aflăm | Ce spunem utilizatorului |
|---|---|---|
| `2xx` | `response.ok` | nimic special: mailul a fost acceptat |
| `400` | cererea greșită (un câmp lipsă) | „Serviciul de email a refuzat mesajul.” |
| `401`, `403` | cheia lipsă sau greșită, contul neactivat | „Serverul nu are acces la serviciul de email ...” |
| `429` | prea multe cereri, limita depășită | „S-au trimis prea multe mailuri ...” |
| `5xx` | problema este la furnizor | „... o problemă temporară. Încercați din nou ...” |
| niciun răspuns | rețea căzută, serviciu blocat: `fetch` aruncă o excepție | „Serviciul de email nu poate fi contactat ...” |

Ultimul rând este cel mai periculos: fără o limită, cererea poate aștepta minute întregi, iar utilizatorul vede o pagină care „se încarcă” la nesfârșit. Punem deci un **timp maxim de așteptare** (*timeout*): după 10 secunde, cererea se anulează.

Mesajele tehnice (răspunsul exact al lui Brevo) se scriu în **jurnalul serverului**, pentru programator. Utilizatorul primește un mesaj pe care îl înțelege, fără detalii despre cheie sau despre furnizor.

### În proiect

`api/src/mail/brevo-mail.service.ts` (fragment):

```ts
export const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

export class BrevoMailService extends MailService {
  private readonly logger = new Logger('Brevo');

  // fetchFn: functia fetch a lui Node.js, primita ca parametru (se poate inlocui, de exemplu intr-un test)
  constructor(
    private readonly options: BrevoOptions,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    super();
  }

  async send(message: MailMessage): Promise<void> {
    const body = {
      sender: { name: this.options.senderName, email: this.options.senderEmail },
      to: [{ email: message.to, name: message.toName }],
      subject: message.subject,
      htmlContent: message.html,
      ...(this.options.sandbox ? { headers: { 'X-Sib-Sandbox': 'drop' } } : {}),
    };

    let response: Response;
    try {
      response = await this.fetchFn(BREVO_URL, {
        method: 'POST',
        headers: { 'api-key': this.options.apiKey, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.options.timeoutMs), // fara raspuns in 10 s: TimeoutError
      });
    } catch (error) {
      const timeout = error instanceof Error && error.name === 'TimeoutError';
      throw new MailDeliveryError(timeout ? 'Serviciul de email nu a răspuns la timp. ...' : 'Serviciul de email nu poate fi contactat. ...');
    }

    if (response.ok) {
      const data = (await response.json().catch(() => ({}))) as { messageId?: string };
      this.logger.log(`Mail acceptat pentru ${message.to}: ${data.messageId ?? 'fara messageId'}`);
      return;
    }
    const detail = await response.text().catch(() => '');
    this.logger.error(`Brevo a raspuns ${response.status}: ${detail}`); // pentru programator
    throw new MailDeliveryError(userMessage(response.status), response.status); // pentru utilizator
  }
}
```

- `fetch` este funcția din capitolul 2 a interfeței, care există și în Node.js: serverul nostru devine, la rândul lui, **client** al altui server;
- `AbortSignal.timeout(10_000)` anulează cererea după 10 000 ms;
- `MailDeliveryError` este o eroare a noastră, cu un mesaj pentru utilizator și codul primit (`status`);
- `fetchFn` vine prin constructor, cu valoarea implicită `fetch`. Aplicația nu dă alt argument, dar un alt cod poate da o funcție proprie, care nu face cereri reale (de exemplu un test, în capitolul 14).

### Rezultat

Serverul pornit cu o cheie inventată (`BREVO_API_KEY=xkeysib-cheie-de-proba-invalida`): secretariatul apasă „Retrimite mailul”. Cererea pleacă real la Brevo, care răspunde `401`. Jurnalul serverului:

```text
ERROR [Brevo] Brevo a raspuns 401: {"message":"Key not found","code":"unauthorized"}
```

iar interfața primește:

```text
HTTP/1.1 503 Service Unavailable
{"message":"Serverul nu are acces la serviciul de email (cheia API lipsește, nu este validă sau contul nu este activat).","error":"Service Unavailable","statusCode":503}
```

Pentru clientul nostru, codul este `503` (serviciul de care depindem nu este disponibil), nu `401`: utilizatorul aplicației este autentificat corect, problema este între serverul nostru și Brevo.

> [!IMPORTANT]
> **Rezultat de verificat cu o cheie reală.** Cu o cheie validă și un expeditor verificat, jurnalul serverului trebuie să arate `LOG [Brevo] Mail acceptat pentru ...: <messageId>`, iar mailul trebuie să ajungă în căsuța destinatarului (verificați și dosarul Spam). Cu `BREVO_SANDBOX=1`, Brevo răspunde tot `201`, dar nu trimite mailul. Acest rezultat nu a putut fi verificat la scrierea lecției, pentru că nu exista un cont Brevo al cursului.

## 12.5 Linkul de confirmare: token, amprentă, expirare

### Teorie

Linkul din mail trebuie să dovedească „cine a deschis linkul are acces la căsuța de email”. Pentru asta:

- linkul conține un **token** aleator, imposibil de ghicit: 32 de octeți de la generatorul criptografic al sistemului (`crypto.randomBytes`), adică 2²⁵⁶ valori posibile. Un număr (`?id=21`) s-ar putea ghici;
- în baza de date păstrăm doar **amprenta** tokenului, SHA-256 (ca la parole, în capitolul 9). Cine ar citi baza (o copie de siguranță pierdută) nu poate construi linkurile;
- linkul **expiră** după 24 de ore și se poate folosi **o singură dată**;
- un link nou îl anulează pe cel vechi; o adresă schimbată trebuie confirmată din nou.

**Ordinea operațiilor** contează: întâi salvăm studentul și linkul în baza de date, **apoi** trimitem mailul, **în afara tranzacției**. Un apel în rețea poate dura secunde; o tranzacție deschisă în acest timp ar bloca liniile din baza de date. Și invers: dacă serviciul de mail nu răspunde, studentul rămâne salvat, iar mailul se poate retrimite.

### În proiect

Tabela nouă și coloana nouă, în `baza-si-teste/sql/05_confirmari_email.sql`:

```sql
ALTER TABLE studenti ADD COLUMN email_confirmat_la timestamptz;

CREATE TABLE confirmari_email (
    pk_confirmare integer GENERATED BY DEFAULT AS IDENTITY,
    pk_student    integer      NOT NULL,
    email         varchar(100) NOT NULL,
    token_hash    char(64)     NOT NULL,
    creat_la      timestamptz  NOT NULL DEFAULT now(),
    expira_la     timestamptz  NOT NULL,
    folosit_la    timestamptz,
    CONSTRAINT pk_confirmari_email PRIMARY KEY (pk_confirmare),
    CONSTRAINT uk_confirmari_token UNIQUE (token_hash),
    CONSTRAINT ck_confirmari_expira CHECK (expira_la > creat_la),
    CONSTRAINT fk_confirmari_stud FOREIGN KEY (pk_student) REFERENCES studenti (pk_student) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON confirmari_email TO estudent_app;
```

Baza de lucru există deja, deci scriptul nou nu rulează singur (ca în capitolul 9). Îl rulăm o dată, apoi aducem tabela în Prisma (capitolul 2):

```powershell
docker exec estudent-app-db psql -U postgres -d estudent -f /docker-entrypoint-initdb.d/05_confirmari_email.sql
cd api
npx prisma db pull
npx prisma generate
```

Tokenul, în `api/src/email-confirmation/confirmation-token.ts`:

```ts
export function newToken(): string {
  return randomBytes(32).toString('base64url'); // 43 de caractere, bune intr-o adresa web
}
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex'); // 64 de cifre hexa
}
```

Trimiterea, în `EmailConfirmationService.sendLink` (`api/src/email-confirmation/email-confirmation.service.ts`):

```ts
// 1. salvarea in baza de date (o tranzactie scurta, fara apeluri in retea)
const token = newToken();
await this.prisma.$transaction([
  this.prisma.confirmari_email.deleteMany({ where: { pk_student: studentId, folosit_la: null } }),
  this.prisma.confirmari_email.create({
    data: { pk_student: studentId, email: student.email, token_hash: hashToken(token), expira_la: expiresAt() },
  }),
]);

// 2. abia apoi, apelul serviciului web; un esec nu anuleaza ce s-a salvat
const link = `${appUrl()}/confirmare-email?token=${token}`;
try {
  await this.mail.send(confirmationMessage(student.email, name, link));
} catch (error) {
  if (error instanceof MailDeliveryError) throw new ServiceUnavailableException(error.message);
  throw error;
}
```

Confirmarea, în `confirm(token)`: caută amprenta, apoi verifică pe rând. Linkul necunoscut dă `400`, linkul folosit `409`, linkul expirat `410 Gone` („a existat, dar nu mai există”), iar adresa schimbată între timp dă `400`. La sfârșit, într-o tranzacție, marchează linkul ca folosit și completează `email_confirmat_la`. Condiția `folosit_la: null` din `updateMany` face ca, din două cereri sosite deodată cu același link, doar una să reușească.

Rutele, în `EmailConfirmationController`:

| Ruta | Cine | Ce face |
|---|---|---|
| `POST /api/confirmare-email` `{ "token": "..." }` | oricine (`@Public()`) | confirmă adresa |
| `POST /api/studenti/:id/confirmare-email` | secretariatul | trimite un link nou („Retrimite mailul”) |

Cererea și răspunsul sunt, ca de obicei, tipuri comune, în `shared/src/email-confirmation.ts`: `ConfirmEmail` (`{ token }`, implementat de `ConfirmEmailDto`) și `EmailConfirmation` (`{ email, mesaj }`, răspunsul ambelor rute). Tipul `StudentDetail` din `shared/src/students.ts` primește câmpul `email_confirmat_la: string | null`.

Iar în `StudentsController`, după `create` și după un `update` care schimbă adresa, mailul se trimite **după** salvare. Un eșec doar se scrie în jurnal: studentul rămâne salvat.

### Rezultat

Linia din `confirmari_email` după adăugarea studentei Maria Popescu (cheia 21). Tokenul din link (`Gs2fmYJ...`) nu apare nicăieri în baza de date:

```text
 pk_confirmare | pk_student |              email               |                            token_hash                            |          creat_la          |         expira_la          | folosit_la
---------------+------------+----------------------------------+------------------------------------------------------------------+----------------------------+----------------------------+------------
             1 |         21 | maria.popescu@student.exemplu.ro | 8dec28bccc147b01a35e8e32fc3251f0aec6684fc1f19b45e1cfcac766be825b | 2026-12-15 13:44:05.342+00 | 2026-12-16 13:44:05.338+00 |
```

Un token scris greșit:

```text
PS> curl.exe -X POST localhost:3000/api/confirmare-email -H "Content-Type: application/json" -d '{\"token\":\"abc\"}'
{"message":["Linkul de confirmare nu este valid."],"error":"Bad Request","statusCode":400}
```

## 12.6 Pagina `/confirmare-email`

### Teorie

Linkul din mail duce la interfața web: `http://localhost:5173/confirmare-email?token=...`. Pagina citește tokenul din adresă (`useSearchParams`, capitolul 3), îl trimite serverului și arată una dintre stările:

- linkul nu are token;
- se confirmă (cererea este în curs);
- confirmat;
- eroare (linkul expirat, folosit sau greșit), cu mesajul serverului.

Pagina este **publică**: studentul o deschide din mail, de obicei fără să fie autentificat în aplicație.

Cererea trebuie trimisă **o singură dată**. În dezvoltare, React desenează componentele de două ori (*StrictMode*), ca să scoată la iveală efectele scrise greșit. Un `useEffect` cu `fetch` ar trimite deci tokenul de două ori, iar a doua cerere ar primi „Linkul a fost deja folosit”. `useQuery` (capitolul 6) trimite o singură cerere pentru aceeași cheie, oricâte componente o cer în același timp.

### În proiect

`web/src/pages/ConfirmEmailPage.tsx`:

```tsx
export function ConfirmEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''

  const { data, error, isPending } = useQuery({
    queryKey: ['confirmare-email', token],
    queryFn: () => confirmEmail(token),
    enabled: token !== '', // fara token nu se trimite nimic
    retry: false,
    staleTime: Infinity, // raspunsul nu se mai cere din nou
  })

  return (
    <section className="confirmare">
      <h1>Confirmarea adresei de email</h1>
      {token === '' && <p className="eroare" role="alert">Linkul nu conține codul de confirmare. ...</p>}
      {token !== '' && isPending && <p className="info">Se confirmă adresa...</p>}
      {error && <p className="eroare" role="alert">{error.message}</p>}
      {data && <p className="succes" role="status">{data.mesaj}</p>}
      <p><Link to="/">Pagina de start</Link></p>
    </section>
  )
}
```

Ruta este în `App.tsx`, în afara lui `RequireAuth`:

```tsx
<Route path="confirmare-email" element={<ConfirmEmailPage />} />
```

`confirmEmail(token)` (în `api.ts`) trimite `POST /api/confirmare-email`. Am ales `POST`, nu `GET`, pentru că cererea **schimbă** date. Unele programe de email deschid singure linkurile din mailuri, ca să verifice dacă sunt periculoase. Un `GET` care confirmă adresa ar putea fi „consumat” de un astfel de program. Pagina se încarcă prin `GET`, dar confirmarea are loc doar când rulează codul paginii.

### Rezultat

Linkul din consola serverului, deschis în browser, fără autentificare:

![Adresa confirmată](img/12-confirmare.png)

Același link, deschis a doua oară:

![Linkul a fost deja folosit](img/12-link-folosit.png)

## 12.7 Fișa studentului: starea adresei și „Retrimite mailul”

### Teorie

Fișa arată lângă adresă eticheta „confirmat” sau „neconfirmat”. Pentru o adresă neconfirmată, secretariatul are butonul **„Retrimite mailul”**. După o trimitere reușită, butonul se dezactivează 60 de secunde și arată câte secunde au rămas: un clic repetat ar trimite mailuri în plus și ar consuma limita zilnică.

Numărătoarea inversă se face cu un **temporizator** (`setTimeout`) pornit dintr-un `useEffect`. Un efect poate întoarce o funcție de **curățenie**, pe care React o apelează înainte de următoarea rulare a efectului sau când componenta dispare de pe ecran. Fără ea, un temporizator ar continua să ruleze după ce utilizatorul a plecat de pe pagină.

### În proiect

`web/src/components/ResendConfirmation.tsx`:

```tsx
export const PAUSE_SECONDS = 60

export function ResendConfirmation({ studentId }: { studentId: number }) {
  const [secondsLeft, setSecondsLeft] = useState(0)
  const resend = useMutation({
    mutationFn: () => resendConfirmation(studentId),
    onSuccess: () => setSecondsLeft(PAUSE_SECONDS),
  })

  useEffect(() => {
    if (secondsLeft <= 0) return
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer) // curatenia
  }, [secondsLeft])

  const waiting = secondsLeft > 0
  return (
    <div className="retrimite">
      <button type="button" className="secundar" onClick={() => resend.mutate()} disabled={resend.isPending || waiting}>
        {resend.isPending ? 'Se trimite...' : waiting ? `Retrimite mailul (${secondsLeft} s)` : 'Retrimite mailul'}
      </button>
      {resend.data && <p className="succes" role="status">{resend.data.mesaj}</p>}
      {resend.error && <p className="eroare" role="alert">{resend.error.message}</p>}
    </div>
  )
}
```

Fiecare schimbare a lui `secondsLeft` pornește un nou `setTimeout` de o secundă, până la 0. Pe `StudentPage`, butonul apare doar pentru secretariat și doar pentru o adresă neconfirmată:

```tsx
{hasRole(user, 'secretariat') && student.email && !student.email_confirmat_la && (
  <ResendConfirmation studentId={student.pk_student} />
)}
```

Pauza din interfață ajută utilizatorul cinstit, dar nu oprește pe cineva care trimite cereri direct la server. Limita pe server o adăugăm în capitolul 14.

### Rezultat

Fișa unei studente noi, după „Retrimite mailul”:

![Fișa: adresa neconfirmată și butonul în pauză](img/12-fisa-neconfirmat.png)

După deschiderea linkului:

![Fișa: adresa confirmată](img/12-fisa-confirmat.png)

## Rulează și verifică

Din folderul proiectului (capitolul nu aduce pachete noi; scriptul SQL și Prisma, ca în 12.5):

```powershell
docker compose up -d db
docker exec estudent-app-db psql -U postgres -d estudent -f /docker-entrypoint-initdb.d/05_confirmari_email.sql
cd api
npx prisma db pull
npx prisma generate
cd ..
npm run start:dev -w api
```

În altă fereastră:

```powershell
npm run dev -w web
```

1. Autentificați-vă ca `secretariat` (http://localhost:5173) și adăugați un student cu adresa voastră de email. În fereastra serverului apare mailul, cu linkul (rezultatul din 12.2); în `psql`, tabela `confirmari_email` are o linie nouă, cu amprenta tokenului (rezultatul din 12.5). Deschideți linkul: adresa este confirmată (captura din 12.6), iar pe fișă apare „confirmat” (12.7).
2. Deschideți același link a doua oară: „Linkul a fost deja folosit” (12.6).
3. Pe fișa unui student cu adresă neconfirmată, apăsați „Retrimite mailul”: butonul așteaptă 60 de secunde (12.7). Deschideți linkul din mailul anterior: nu mai este valid.
4. Un token scris greșit, trimis cu `curl.exe`, primește `400` (rezultatul din 12.5).
5. Cu un cont Brevo (tema din capitolul 11): creați cheia API, scrieți-o în `api/.env` (`BREVO_API_KEY`, `MAIL_EXPEDITOR`), reporniți serverul și adăugați un student cu adresa voastră. Încercați întâi cu `BREVO_SANDBOX=1`: jurnalul arată `Mail acceptat`, dar mailul nu vine. Cu o cheie greșită, „Retrimite mailul” dă mesajul din 12.4.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `relation "confirmari_email" does not exist` | scriptul `baza-si-teste/sql/05_confirmari_email.sql` nu a rulat pe baza de lucru (rulează singur doar la prima pornire) |
| `Property 'confirmari_email' does not exist on type 'PrismaService'` | după scriptul SQL nu s-au rulat `npx prisma db pull` și `npx prisma generate` |
| `Nest can't resolve dependencies of the EmailConfirmationService (PrismaService, ?)` | `MailModule` nu este importat în `AppModule` (sau lipsește `@Global()`) |
| Brevo răspunde `401` `Key not found` | cheia este greșită, are spații sau a fost revocată |
| Brevo răspunde `401` deși cheia este bună | adresa IP a serverului nu este autorizată (*Authorized IPs* din contul Brevo) |
| mailul nu ajunge, deși jurnalul arată `Mail acceptat` | `BREVO_SANDBOX=1`, expeditorul nu este verificat sau mailul este în dosarul Spam |
| „Linkul a fost deja folosit” la prima deschidere | confirmarea se trimite dintr-un `useEffect` și rulează de două ori în *StrictMode*; folosiți `useQuery` |
| linkul din mail duce la `localhost:5173`, dar interfața rulează în altă parte | `APP_URL` nu este setat corect |
| cheia API apare în `git status` | ați scris-o în `.env.example` sau `api/.env` nu este în `.gitignore`; revocați cheia |

## Lucrează singur

Pornind de la `etapa-12`:

1. În lista studenților, adăugați lângă adresa de email un semn pentru adresele neconfirmate (serverul trebuie să trimită și `email_confirmat_la` în lista din `GET /api/studenti`).
2. Pregătiți capitolul 13: adăugați ruta publică `GET /api/stare/baza`, care rulează `SELECT 1` prin Prisma și răspunde `{ "baza_de_date": "ok" }`, iar dacă baza nu răspunde, `503 Service Unavailable` cu mesajul „Baza de date nu răspunde”. Docker o va folosi ca să afle când serverul este gata. Verificați pornind aplicația (http://localhost:3000/api/stare/baza răspunde `{ "baza_de_date": "ok" }`; după `docker compose stop db`, răspunde `503`; apoi `docker compose start db`) și comparați cu soluția: `git diff etapa-12 etapa-13 -- api/src web/src shared`. Codul etapei 13 folosește și pachetul nou `@nestjs/config` (capitolul 13, secțiunea 13.1); instalați-l întâi, din rădăcină: `npm install @nestjs/config@12 -w api`.
3. Citiți `confirmationMessage` (`api/src/email-confirmation/confirmation-message.ts`): de ce numele trece prin `escapeHtml` în `html`, dar nu și în `text`? Ce ar vedea în mail un student numit `<b>Ion</b>` dacă `escapeHtml` ar lipsi?

## Întrebări de verificare

1. Ce este un serviciu web și ce diferență este între trimiterea unui mail prin API-ul Brevo și prin SMTP?
2. De ce cheia API nu intră în Git? Ce faceți dacă a ajuns totuși într-un commit public?
3. De ce `MailService` este o clasă abstractă și nu o interfață?
4. Ce face `useFactory` în providerul lui `MailService`?
5. De ce mailul se trimite după salvarea studentului și nu în aceeași tranzacție?
6. De ce în baza de date păstrăm amprenta tokenului și nu tokenul?
7. De ce serverul nostru răspunde `503` când Brevo răspunde `401`?
8. De ce pagina de confirmare folosește `useQuery` și nu `useEffect` cu `fetch`?
9. Ce face funcția întoarsă de `useEffect` în `ResendConfirmation`?

<details>
<summary>Răspunsuri</summary>

1. Un program de pe alt server, folosit prin HTTP și JSON, după regulile din documentația furnizorului. Prin API trimitem o cerere HTTP cu cheia noastră, iar furnizorul livrează mailul cu serverele lui. SMTP este protocolul de livrare a mailurilor: ar trebui să avem și să configurăm propriul server de mail.
2. Cine are cheia trimite mailuri în numele contului nostru și îi consumă limita. Dacă a ajuns publică, o revocăm din contul Brevo și generăm alta; ștergerea commit-ului nu ajunge, cheia a fost deja văzută.
3. NestJS caută providerii după token la rulare. Interfețele dispar la compilare, clasele (și cele abstracte) rămân. Clasa abstractă obligă implementările să aibă metoda `send`.
4. Construiește obiectul la pornirea aplicației: dacă există cheia, un `BrevoMailService`, altfel un `ConsoleMailService`. Restul aplicației primește obiectul fără să știe care este.
5. Apelul în rețea poate dura sau eșua; o tranzacție deschisă în acest timp ar bloca baza de date, iar un mail eșuat ar anula salvarea. Studentul rămâne salvat, iar mailul se poate retrimite.
6. Ca o copie a bazei de date să nu permită confirmarea adreselor altora. Serverul calculează amprenta tokenului primit și o caută.
7. Clientul nostru este autentificat corect; problema este între serverul nostru și serviciul de care depinde (cheia lui), deci serviciul nostru nu este disponibil pentru această operație. `401` i-ar spune interfeței că sesiunea utilizatorului a expirat.
8. În dezvoltare, React rulează efectele de două ori (StrictMode), iar tokenul s-ar trimite de două ori: a doua cerere ar primi „deja folosit”. `useQuery` trimite o singură cerere pentru aceeași cheie.
9. Oprește temporizatorul (`clearTimeout`) înainte de pasul următor sau când componenta dispare de pe ecran, ca să nu ruleze cod pentru o componentă care nu mai există.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-11 etapa-12 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 28 files changed, 632 insertions(+), 20 deletions(-)
```

Pe scurt:

- `baza-si-teste/sql/05_confirmari_email.sql`: coloana `studenti.email_confirmat_la` și tabela `confirmari_email`;
- `shared/`: `ConfirmEmail`, `EmailConfirmation` (`shared/src/email-confirmation.ts`) și câmpul `email_confirmat_la` în `StudentDetail`;
- `api/`:
  - `prisma/schema.prisma` (după `prisma db pull`);
  - `src/mail/`: `MailService` (clasa abstractă), `BrevoMailService`, `ConsoleMailService`, `MailModule` (provider cu `useFactory`);
  - `src/email-confirmation/`: tokenul, mesajul, `EmailConfirmationService`, `EmailConfirmationController`;
  - `StudentsController` trimite mailul după `create` și după schimbarea adresei; `StudentsService.update` anulează confirmarea unei adrese schimbate;
  - `.env.example` (variabilele de mail);
- `web/`: `ConfirmEmailPage` (ruta publică `/confirmare-email`), `ResendConfirmation`, eticheta din `StudentInfo`, `api.ts`, stilurile;
