# 12. Importul și exportul datelor

## Obiectivul etapei

Secretariatul primește lista studenților din anul I ca tabel Excel. În loc să-i introducă unul câte unul, o salvează ca fișier **CSV** și o **importă** dintr-o singură operație. Profesorii și secretariatul **descarcă** catalogul unei grupe ca fișier CSV, pe care îl deschid în Excel. Pe server învățăm **interceptoarele** (`FileInterceptor` pentru fișierele primite și un interceptor propriu care scrie cererile în consolă) și trimiterea unui fișier cu **`StreamableFile`**. În interfață învățăm câmpul `<input type="file">`, obiectele **`FormData`**, **`Blob`** și **`File`**, plus hook-ul **`useRef`**.

## Ce trebuie să știi dinainte

- [Capitolul 5](05-formulare.md): DTO-urile și `class-validator`; `FormData` folosit la formularul de căutare.
- [Capitolul 6](06-stergere-erori-documentatie.md): `PrismaExceptionFilter` (constrângerile încălcate devin `409`).
- [Capitolul 9](09-autentificare.md) și [capitolul 10](10-roluri.md): gărzile, antetul `Authorization`, `@Roles(...)`.
- Din Excel: „Salvare ca” → tipul „CSV UTF-8”.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - scrii și citești fișiere CSV (separatorul `;`, ghilimelele, BOM-ul);
> - adaugi ruta `GET /api/catalog/export`, care trimite un fișier cu `StreamableFile`;
> - descarci fișierul în browser cu `fetch`, `Blob` și o legătură `<a download>`;
> - adaugi ruta `POST /api/studenti/import`, cu `FileInterceptor`, și verifici fiecare linie cu regulile din `CreateStudentDto`;
> - construiești pagina de import cu `<input type="file">`, `FormData` și `useRef`;
> - scrii un interceptor propriu, `LoggingInterceptor`.

## 12.1 Fișierele CSV

### Teorie

**CSV** (Comma-Separated Values, „valori separate prin virgulă”) este un tabel scris ca text: o linie pe rând, celulele despărțite printr-un separator. Îl deschid și îl salvează Excel, LibreOffice, Google Sheets, orice limbaj de programare.

```text
Nr.;Nume;Prenume;Nota;Data examenului
1;Ichim;Andrei;7;2026-01-21
```

Trei detalii fac diferența între un fișier care se deschide corect și unul stricat:

1. **Separatorul.** Numele spune „virgulă”, dar în română virgula este separatorul zecimal (`7,50`). De aceea Excel cu setările românești folosește **`;`**. Îl folosim și noi.
2. **Ghilimelele.** O celulă care conține separatorul, ghilimele sau un sfârșit de linie se pune între ghilimele, iar ghilimelele din ea se dublează: `Ion "Nelu"` devine `"Ion ""Nelu"""`.
3. **Codificarea.** Textul se salvează ca octeți; `ș`, `ț`, `ă` au octeți diferiți în UTF-8 și în vechea codificare Windows („ANSI”, Windows-1250). Excel recunoaște un fișier UTF-8 după **BOM** (Byte Order Mark): trei octeți, `EF BB BF`, puși la început (caracterul `﻿`). Fără BOM, Excel îl citește ca ANSI și diacriticele apar stricate: în loc de `ș` apar două caractere ciudate, pentru că `ș` are în UTF-8 doi octeți.

### În proiect

Funcțiile sunt în `api/src/common/csv.ts`, folosite și de export, și de import:

```ts
export const SEPARATOR = ';';
export type CsvCell = string | number | null;

// Tabel -> text CSV.
export function toCsv(rows: CsvCell[][]): string {
  return rows.map((row) => row.map(formatCell).join(SEPARATOR)).join('\r\n') + '\r\n';
}

function formatCell(cell: CsvCell): string {
  if (cell === null) return '';
  const text = String(cell);
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
```

`parseCsv(text)` face drumul invers: parcurge textul caracter cu caracter și ține minte dacă este între ghilimele (`quoted`). Înainte, scoate BOM-ul și acceptă liniile terminate cu `\r\n` (Windows) sau `\n` (Linux, macOS). Liniile goale sunt ignorate.

> [!NOTE]
> **Observație: `CsvCell[][]`.** Un tabel este o listă de linii, iar o linie este o listă de celule: `CsvCell[][]` înseamnă `Array<Array<CsvCell>>`. Tipul uniune `string | number | null` permite celule cu text, cu numere sau goale, iar `formatCell` le tratează pe toate trei.

### Rezultat

Testul `api/src/common/csv.spec.ts` verifică și „drumul dus-întors”: ce scrie `toCsv` citește `parseCsv` exact la fel, chiar cu `;`, ghilimele și sfârșit de linie într-o celulă.

```ts
const rows = [['a;b', 'Ion "Nelu"', 'x\ny']];
expect(parseCsv(toCsv(rows))).toEqual(rows);
```

## 12.2 Trimiterea unui fișier: `StreamableFile`

### Teorie

Până acum, metodele controlerelor întorceau obiecte, pe care Nest le transforma în **JSON**. Un fișier se trimite altfel: ca **octeți**, cu două antete HTTP:

- `Content-Type: text/csv; charset=utf-8` – ce fel de conținut este;
- `Content-Disposition: attachment; filename="catalog-6403-SAD1-2025-2026.csv"` – `attachment` cere browserului să-l **descarce** (nu să-l afișeze), cu numele dat.

În NestJS, metoda întoarce un **`StreamableFile`**: un obiect care împachetează octeții (un `Buffer`) sau un flux (stream) și pune antetele. Nest îl recunoaște și trimite conținutul ca atare, fără JSON. Restul aplicației rămâne la fel: garda, rolurile și filtrele de excepții funcționează ca la orice rută.

### În proiect

Serviciul refolosește `findCatalog` (capitolul 7) și construiește tabelul (`api/src/catalog/catalog.service.ts`):

```ts
async exportCatalog(groupId: number, disciplineId: number, yearId: number) {
  const catalog = await this.findCatalog(groupId, disciplineId, yearId);
  const rows = catalog.randuri.map((r, index) => [
    index + 1,
    r.nume_student,
    r.prenume_student,
    r.nota,
    r.data_examen ? r.data_examen.toISOString().slice(0, 10) : null,
  ]);
  const csv = toCsv([['Nr.', 'Nume', 'Prenume', 'Nota', 'Data examenului'], ...rows]);
  const fileName = `catalog-${catalog.grupa}-${catalog.cod_disciplina}-${catalog.an_universitar ?? yearId}.csv`;
  return { fileName, csv };
}
```

`findCatalog` întoarce acum și `cod_disciplina` (pentru numele fișierului). Ruta, în `CatalogController`, primește aceleași reguli de acces ca restul catalogului (`@Roles('secretariat', 'profesor')` pe clasă):

```ts
@Get('catalog/export')
async exportCatalog(
  @Query('grupa', ParseIntPipe) groupId: number,
  @Query('disciplina', ParseIntPipe) disciplineId: number,
  @Query('an', ParseIntPipe) yearId: number,
): Promise<StreamableFile> {
  const { fileName, csv } = await this.catalog.exportCatalog(groupId, disciplineId, yearId);
  return new StreamableFile(Buffer.from('﻿' + csv, 'utf8'), {
    type: 'text/csv; charset=utf-8',
    disposition: `attachment; filename="${fileName}"`,
  });
}
```

> [!NOTE]
> **Observație: `Buffer`.** `Buffer` este tipul din Node.js pentru o secvență de **octeți** (nu de caractere). `Buffer.from(text, 'utf8')` codifică textul: `ș` devine doi octeți, `C8 99`. Diferența contează: `'ș'.length` este 1, iar `Buffer.from('ș').length` este 2. Antetul `Content-Length` numără octeții.

### Rezultat

Cu tokenul din capitolul 9 (`$T`), cererea reală și răspunsul serverului (fără antetele de dată și conexiune):

```text
> curl -i "localhost:3000/api/catalog/export?grupa=5&disciplina=7&an=2" -H "Authorization: Bearer $T"
HTTP/1.1 200 OK
Content-Type: text/csv; charset=utf-8
Content-Disposition: attachment; filename="catalog-6403-SAD1-2025-2026.csv"
Content-Length: 222

Nr.;Nume;Prenume;Nota;Data examenului
1;Ichim;Andrei;7;2026-01-21
2;Iosub;Ioan;6;2026-01-21
3;Jora;Bogdan;10;2026-01-21
4;Lemnariu;Ana-Maria;9;2026-01-21
5;Maxim;Ciprian;8;2026-01-21
6;Maxim;Manuela;5;2026-01-21
```

BOM-ul nu se vede în terminal, dar este primul „caracter” din fișier: primii octeți sunt `357 273 277` (în octal), adică `EF BB BF`. Un student care cere exportul primește `403`, ca la catalog.

## 12.3 Descărcarea în browser: `Blob` și `<a download>`

### Teorie

O legătură obișnuită (`<a href="/api/catalog/export?...">`) nu merge: browserul nu trimite antetul `Authorization` la un clic pe legătură, deci serverul răspunde `401`. Cererea se face din cod, cu `fetch`, iar descărcarea în trei pași:

1. `await raspuns.blob()` – conținutul răspunsului ca **`Blob`** (Binary Large Object): octeți, cu un tip (`text/csv`), păstrați în memoria browserului.
2. `URL.createObjectURL(blob)` – o adresă temporară, de forma `blob:http://localhost:5173/3f2a...`, care arată spre acel conținut.
3. O legătură `<a href="blob:..." download="catalog-....csv">`, „apăsată” din cod cu `link.click()`. Atributul `download` cere salvarea, cu numele dat. Apoi `URL.revokeObjectURL` eliberează memoria.

Numele fișierului îl citim din antetul `Content-Disposition`, ca să nu-l construim de două ori (pe server și în browser).

### În proiect

Funcția `downloadFile` din `web/src/api.ts`:

```ts
export async function downloadFile(url: string): Promise<{ blob: Blob; fileName: string }> {
  const raspuns = await fetch(url, { headers: authHeaders() })
  if (!raspuns.ok) await readResponse(raspuns, url) // arunca ApiError, cu mesajul serverului
  const disposition = raspuns.headers.get('content-disposition') ?? ''
  const fileName = /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'fisier'
  return { blob: await raspuns.blob(), fileName }
}
```

Salvarea, în `web/src/save-file.ts`:

```ts
export function saveFile(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}
```

`CatalogEditor` are butonul „Descarcă CSV”, pentru toți cei care văd catalogul. Descărcarea este o mutație TanStack Query (capitolul 5): avem gratuit starea `isPending` (butonul se dezactivează) și eroarea.

```tsx
const download = useMutation({
  mutationFn: () => downloadFile(`/api/catalog/export?grupa=${group}&disciplina=${discipline}&an=${year}`),
  onSuccess: ({ blob, fileName }) => saveFile(blob, fileName),
})
```

> [!TIP]
> Un `Blob` se poate construi și direct în browser, fără server: pagina de import (12.5) are legătura „Descarcă un model”, care salvează `new Blob([antet + exemplu], { type: 'text/csv' })` cu aceeași funcție `saveFile`.

### Rezultat

![Catalogul cu legătura „Descarcă CSV”](img/12-catalog-csv.png)

La clic, browserul salvează `catalog-6403-SAD1-2025-2026.csv`. Captura a fost făcută cu Playwright, care a prins descărcarea și a salvat fișierul: conținutul este cel din 12.2, cu BOM-ul la început. Deschideți-l în Excel și verificați coloanele și diacriticele.

## 12.4 Interceptoarele: `FileInterceptor` și fișierul primit

### Teorie

Un formular HTML cu un fișier nu se trimite ca JSON, ci ca **`multipart/form-data`**: corpul cererii are mai multe **părți**, despărțite de un șir ales de browser (*boundary*). Fiecare parte are numele câmpului și conținutul lui, iar pentru fișiere și numele fișierului:

```text
Content-Type: multipart/form-data; boundary=----WebKitFormBoundary7MA4YWxk
------WebKitFormBoundary7MA4YWxk
Content-Disposition: form-data; name="fisier"; filename="studenti-noi.csv"
Content-Type: text/csv

nume_student;prenume_student;...
------WebKitFormBoundary7MA4YWxk--
```

Desfacerea acestui format o face biblioteca **multer**, inclusă în `@nestjs/platform-express`. Nest o folosește printr-un **interceptor**: `FileInterceptor('fisier')`.

Un **interceptor** este o clasă care „învelește” metoda controlerului: are cod **înainte** de ea și **după** ea. Ordinea în care trece o cerere prin Nest:

```text
cerere ─► gărzi ─────────► interceptoare ─► pipe-uri ─────────► metoda controlerului
          AuthGuard,       (înainte)         ValidationPipe,             │
          RolesGuard                         ParseIntPipe                │
                                                                         ▼
răspuns ◄─────────────────────────────────── interceptoare (după) ◄──────┘

o excepție aruncată oriunde pe drum ─► filtrele de excepții (PrismaExceptionFilter) ─► răspunsul de eroare
```

`FileInterceptor` lucrează **înainte**: citește partea `fisier` din corpul cererii și o pune la dispoziția decoratorului `@UploadedFile()`. Opțiunea `limits.fileSize` oprește citirea unui fișier prea mare: răspunsul este `413 Payload Too Large`, iar metoda nu mai rulează.

### În proiect

Ruta din `api/src/students/students.controller.ts` (doar secretariatul):

```ts
@Roles('secretariat')
@Post('import')
@UseInterceptors(FileInterceptor('fisier', { limits: { fileSize: MAX_IMPORT_BYTES } }))
@ApiConsumes('multipart/form-data')
@ApiBody({ schema: { type: 'object', properties: { fisier: { type: 'string', format: 'binary' } } } })
async importStudents(@UploadedFile() file: Express.Multer.File | undefined) {
  if (!file) throw new BadRequestException('Alegeți un fișier CSV');
  if (!file.originalname.toLowerCase().endsWith('.csv')) {
    throw new BadRequestException('Fișierul trebuie să aibă extensia .csv');
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(file.buffer);
  } catch {
    throw new BadRequestException('Salvați fișierul cu codificarea UTF-8 (în Excel: CSV UTF-8)');
  }
  const { students, errors } = await readStudentsCsv(text);
  if (errors.length > 0) throw new BadRequestException(errors);
  return this.students.createMany(students);
}
```

Pașii:

- `file.buffer` are octeții fișierului; `TextDecoder` cu `fatal: true` îi transformă în text și **refuză** octeții care nu sunt UTF-8 valid. Un CSV salvat ca ANSI ar fi intrat altfel în bază cu diacriticele stricate.
- `readStudentsCsv` (`api/src/students/student-import.ts`) verifică antetul, apoi **fiecare linie cu aceleași reguli ca formularul**: transformă celulele într-un obiect, `plainToInstance(CreateStudentDto, ...)` face din el un `CreateStudentDto`, iar `validate()` din `class-validator` întoarce regulile încălcate. `ValidationPipe` face același lucru pentru corpul JSON; aici datele vin dintr-un fișier, deci îl apelăm noi.
- O singură linie greșită înseamnă `400`, cu toate mesajele, și **niciun** student adăugat: secretariatul corectează fișierul și îl trimite din nou.
- `createMany` (`StudentsService`) adaugă toți studenții cu **o singură** comandă `INSERT`, deci atomic (toți sau niciunul). Un număr matricol care există deja este refuzat de constrângerea `uk_studenti_matricol`, iar `PrismaExceptionFilter` răspunde `409`.

> [!NOTE]
> **Observație: `Express.Multer.File`.** Tipul fișierului primit este declarat de pachetul `@types/multer` (instalat cu `npm install -D @types/multer`) într-un **spațiu de nume global**, `Express.Multer.File`, nu ca export. Un tip global se vede fără `import`, dar doar dacă pachetul lui este în lista `types` din `api/tsconfig.json`: am adăugat acolo `"multer"`. Câmpurile folosite: `originalname` (numele fișierului din calculatorul utilizatorului), `size`, `mimetype` și `buffer` (un `Buffer`).

> [!WARNING]
> Nu vă bazați pe extensie sau pe `mimetype` pentru securitate: le trimite clientul și pot fi orice. Siguranța vine din ce face serverul cu conținutul: aici, îl citește ca text, îl verifică linie cu linie și refuză tot ce nu respectă regulile. Fișierul nu se salvează pe disc și nu se execută.

### Rezultat

Un fișier cu două linii greșite (cererea trimisă cu `curl -F "fisier=@gresit.csv"`):

```json
{"message":["Linia 2: Numele este obligatoriu","Linia 3: Numărul matricol trebuie să fie un număr întreg; Data nașterii are forma AAAA-LL-ZZ; Adresa de email nu este validă"],"error":"Bad Request","statusCode":400}
```

Fără fișier: `{"message":"Alegeți un fișier CSV","error":"Bad Request","statusCode":400}`. Testul `api/test/import-export.e2e-spec.ts` verifică toate cazurile: importul reușit, linia greșită, matricolul care există deja (`409`), alt tip de fișier, codificarea ANSI, fișierul mai mare de 1 MB (`413`), profesorul (`403`). Supertest trimite fișierul cu `.attach('fisier', buffer, 'studenti.csv')`.

## 12.5 Formularul cu fișier: `<input type="file">`, `FormData`, `useRef`

### Teorie

`<input type="file">` deschide fereastra sistemului pentru alegerea unui fișier. După alegere, `e.target.files` este lista fișierelor (aici, cel mult unul), fiecare un obiect **`File`**: un `Blob` cu nume (`name`), mărime (`size`) și tip (`type`).

Pentru trimitere, **`FormData`** construiește corpul `multipart/form-data`:

```ts
const form = new FormData()
form.append('fisier', file) // numele câmpului, așteptat de FileInterceptor('fisier')
await fetch('/api/studenti/import', { method: 'POST', body: form })
```

**Fără** antetul `content-type`: browserul îl pune singur, cu șirul *boundary*. Scris de mână (`multipart/form-data` fără boundary), serverul nu mai poate desface cererea.

Valoarea unui câmp de fișier **nu se poate controla** prin stare, ca la celelalte câmpuri (capitolul 5): din motive de securitate, codul paginii nu poate alege un fișier în locul utilizatorului. Pentru a goli câmpul după import ne trebuie chiar elementul `<input>` din pagină. Asta face **`useRef`**: `const fileInput = useRef<HTMLInputElement>(null)`, apoi `<input ref={fileInput} ...>`. După desenare, `fileInput.current` este elementul. Spre deosebire de `useState`, schimbarea unei referințe nu redesenează componenta.

### În proiect

Pagina nouă `web/src/pages/ImportPage.tsx`, la adresa `/studenti/import` (doar secretariatul, în `App.tsx`); lista studenților are butonul „Import CSV”. Funcția de trimitere, în `web/src/api.ts`:

```ts
export async function sendForm<T>(url: string, form: FormData): Promise<T> {
  const raspuns = await fetch(url, { method: 'POST', headers: authHeaders(), body: form })
  return readResponse<T>(raspuns, url)
}

export function importStudents(file: File): Promise<{ importati: number }> {
  const form = new FormData()
  form.append('fisier', file)
  return sendForm('/api/studenti/import', form)
}
```

Partea principală a paginii:

```tsx
const fileInput = useRef<HTMLInputElement>(null)
const [file, setFile] = useState<File | null>(null)

const upload = useMutation({
  mutationFn: importStudents,
  onSuccess: () => {
    setFile(null)
    if (fileInput.current) fileInput.current.value = '' // campul nu mai arata fisierul trimis
    queryClient.invalidateQueries({ queryKey: ['studenti'] })
  },
})
...
<input
  ref={fileInput}
  type="file"
  accept=".csv,text/csv"
  onChange={(e) => {
    setFile(e.target.files?.[0] ?? null)
    upload.reset()
  }}
/>
```

`accept` filtrează fișierele din fereastra de alegere (doar o sugestie; serverul verifică oricum). Erorile serverului (`ApiError.messages`, capitolul 6) apar ca listă, câte un mesaj pe linie.

> [!NOTE]
> **Observație: tipul `File` și `useRef<HTMLInputElement>(null)`.** `File` extinde `Blob` (moștenire, ca la clase): orice funcție care primește un `Blob` primește și un `File`. La `useRef`, parametrul generic spune ce va conține referința; valoarea inițială este `null`, pentru că elementul nu există înainte de prima desenare. De aceea `fileInput.current` are tipul `HTMLInputElement | null` și se verifică înainte de folosire.

### Rezultat

Butonul „Import CSV” apare doar pentru secretariat:

![Lista studenților cu butonul Import CSV](img/12-lista-import.png)

Un fișier cu greșeli: niciun student adăugat, câte un mesaj pentru fiecare linie greșită.

![Importul refuzat](img/12-import-erori.png)

Fișierul exemplu `docs/exemple/studenti-noi.csv` (trei studenți, cu diacritice) se importă, iar câmpul se golește:

![Importul reușit](img/12-import-reusit.png)

Butonul „Choose File” și textul „No file chosen” sunt desenate de browser, în limba lui, nu de aplicație. Testul `web/test/import-export.test.tsx` verifică faptul că fișierul ales pleacă într-un `FormData`, în câmpul `fisier`, fără antetul `content-type`. jsdom nu are `URL.createObjectURL` și nu descarcă fișiere; testul le înlocuiește și verifică ce fișier ar fi fost salvat.

## 12.6 Un interceptor propriu: `LoggingInterceptor`

### Teorie

Interceptoarele sunt locul potrivit pentru ce se repetă **în jurul** tuturor metodelor: măsurarea duratei, scrierea în jurnal (log), transformarea răspunsului. Un interceptor implementează `NestInterceptor`, cu o singură metodă:

```ts
intercept(context: ExecutionContext, next: CallHandler): Observable<unknown>
```

- codul scris **înainte** de `next.handle()` rulează înaintea metodei controlerului;
- `next.handle()` rulează metoda și întoarce un **`Observable`** (din biblioteca RxJS), adică „rezultatul care va veni”;
- operatorii RxJS, puși cu `.pipe(...)`, lucrează **după** metodă: `tap` se uită la rezultat fără să-l schimbe, `map` l-ar înlocui.

Un interceptor se aplică pe o metodă sau o clasă (`@UseInterceptors`, ca `FileInterceptor`) sau pe toată aplicația (`app.useGlobalInterceptors`).

### În proiect

`api/src/common/logging.interceptor.ts`:

```ts
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthRequest>();
    const start = Date.now();
    const write = (status: number) => {
      const user = request.user?.nume_utilizator ?? '-';
      this.logger.log(`${request.method} ${request.originalUrl} ${status} ${Date.now() - start}ms ${user}`);
    };
    return next.handle().pipe(
      tap({
        next: () => write(http.getResponse<Response>().statusCode),
        error: (error: unknown) => write(error instanceof HttpException ? error.getStatus() : 500),
      }),
    );
  }
}
```

Îl înregistrăm în `api/src/main.ts`, după `configureApp(app)`:

```ts
app.useGlobalInterceptors(new LoggingInterceptor());
```

Nu în `configureApp`: testele e2e ar umple consola cu sute de linii. Interceptorul are propriul test unitar (`logging.interceptor.spec.ts`), cu un `ExecutionContext` fals.

### Rezultat

Consola serverului (`npm run start:dev`) în timpul capturilor acestui capitol:

```text
[Nest] 23808  - 12/11/2026, 9:52:57 AM     LOG [HTTP] POST /api/studenti/import 201 119ms secretariat
[Nest] 23808  - 12/11/2026, 9:53:00 AM     LOG [HTTP] GET /api/catalog/export?grupa=5&disciplina=7&an=2 200 13ms profesor
[Nest] 23808  - 12/11/2026, 9:53:11 AM     LOG [HTTP] POST /api/autentificare 200 142ms -
[Nest] 23808  - 12/11/2026, 9:53:11 AM     LOG [HTTP] POST /api/studenti/import 400 1ms secretariat
```

`POST /api/autentificare` are utilizatorul `-`: ruta este publică, deci garda nu a pus `request.user`. Încercați și o cerere fără token (`curl localhost:3000/api/studenti`): primiți `401`, dar **în consolă nu apare nimic**. Garda rulează înaintea interceptoarelor (diagrama din 12.4) și a oprit cererea înainte ca interceptorul să pornească. Pentru un jurnal al **tuturor** cererilor, NestJS are **middleware**-ul, care rulează înaintea gărzilor (capitolul 14).

Toate testele, după acest capitol:

```text
Aplicatia api/:
  [OK]   npm test
         Test Files  11 passed (11)
         Tests  27 passed (27)
         Test Files  12 passed (12)
         Tests  58 passed (58)
Aplicatia web/:
  [OK]   npm test
         Test Files  13 passed (13)
         Tests  58 passed (58)
TOATE TESTELE AU TRECUT.
```

## Testează

```powershell
docker compose up -d db
cd api
npm install
npm run start:dev
```

În altă fereastră:

```powershell
cd web
npm run dev
```

1. Autentificați-vă ca `profesor`, deschideți catalogul grupei 6403 la SAD1 în 2025-2026 și apăsați „Descarcă CSV”. Deschideți fișierul în Excel și în Notepad.
2. Autentificați-vă ca `secretariat`, deschideți „Studenți” → „Import CSV” și importați `docs/exemple/studenti-noi.csv`. Importați-l a doua oară: răspunsul este `409`, numărul matricol există deja.
3. Stricați fișierul (un nume gol, o dată `2006-02-30`) și urmăriți mesajele. Urmăriți și consola serverului.
4. În Swagger (`/api/docs`), ruta `POST /api/studenti/import` are un câmp de alegere a fișierului.

Studenții importați se șterg din pagina fiecăruia (capitolul 6) sau din `psql`: `DELETE FROM studenti WHERE nr_matricol IN (1101, 1102, 1103);`. Toate testele: `node tests/ruleaza.mjs`.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| diacriticele apar stricate în Excel (două caractere ciudate în loc de `ș`) | lipsește BOM-ul (`﻿`) de la începutul fișierului |
| Excel pune toată linia într-o singură coloană | separatorul nu este cel așteptat de Excel (`,` în loc de `;` pe un sistem în română) |
| `401` la clic pe o legătură spre `/api/catalog/export` | o legătură nu trimite antetul `Authorization`; descărcarea se face cu `fetch` și `Blob` |
| `Unexpected file field - altceva` | numele câmpului din `FormData` (`altceva`) diferă de cel din `FileInterceptor('fisier')` |
| `Multipart: Boundary not found` | antetul `content-type` a fost pus de mână; la `FormData` îl pune browserul |
| `Namespace 'global.Express' has no exported member 'Multer'` | lipsește `@types/multer` sau `"multer"` din `types`, în `tsconfig.json` |
| câmpul de fișier arată fișierul vechi după import | valoarea lui nu vine din stare; se golește prin referință: `fileInput.current.value = ''` |
| o linie din CSV are o coloană în plus | o celulă conține `;` și nu este între ghilimele |

## Lucrează singur

Pornind de la `etapa-12`:

1. Adăugați la import o verificare a numerelor matricole repetate **în același fișier**: mesajul „Linia 5: numărul matricol 1101 apare și pe linia 2”, înainte de orice scriere în bază.
2. Pregătiți capitolul 13: adăugați ruta publică `GET /api/stare/baza`, care rulează `SELECT 1` prin Prisma și răspunde `{ "baza_de_date": "ok" }`, iar dacă baza nu răspunde, `503 Service Unavailable` cu mesajul „Baza de date nu răspunde”. Docker o va folosi ca să afle când serverul este gata. Verificați cu testele din `etapa-13`.

## Întrebări de verificare

1. De ce folosim `;` ca separator și ce rol are BOM-ul?
2. Ce face `StreamableFile` și ce antete pune?
3. De ce nu descărcăm exportul cu o simplă legătură `<a href>`?
4. Ce este un interceptor? Unde se află în drumul unei cereri, față de gărzi și pipe-uri?
5. De ce nu apare în consolă o cerere refuzată cu `401`?
6. De ce nu punem antetul `content-type` când trimitem un `FormData`?
7. De ce importul folosește `CreateStudentDto` și ce câștigăm?
8. De ce avem nevoie de `useRef` pentru câmpul de fișier?

<details>
<summary>Răspunsuri</summary>

1. În română virgula este separatorul zecimal, iar Excel cu setările românești folosește `;` între coloane. BOM-ul (octeții `EF BB BF` de la început) îi spune lui Excel că textul este UTF-8, deci diacriticele se citesc corect.
2. Trimite octeții dați (un `Buffer` sau un flux) ca atare, nu ca JSON, și pune antetele `Content-Type` (tipul conținutului) și `Content-Disposition` (`attachment`, cu numele fișierului), după opțiunile `type` și `disposition`.
3. Browserul nu adaugă antetul `Authorization` la o navigare obișnuită, deci serverul ar răspunde `401`. Cu `fetch` trimitem tokenul, primim conținutul ca `Blob` și îl salvăm printr-o adresă `blob:` și o legătură cu atributul `download`.
4. O clasă care învelește metoda controlerului: are cod înainte de ea și după ea (prin `next.handle()` și operatorii RxJS). Cererea trece prin gărzi, apoi prin interceptoare (partea „înainte”), apoi prin pipe-uri, metodă și din nou prin interceptoare (partea „după”).
5. Garda rulează înaintea interceptoarelor și oprește cererea cu o excepție; interceptorul nu mai apucă să pornească. Un jurnal complet se face cu middleware, care rulează înaintea gărzilor.
6. Corpul `multipart/form-data` are nevoie de șirul *boundary*, ales de browser și scris în antet. Dacă îl punem noi, fără boundary, serverul nu mai poate desface părțile: `Multipart: Boundary not found`.
7. Regulile unui student sunt scrise o singură dată, în DTO; formularul (prin `ValidationPipe`) și importul (prin `validate()`) le aplică la fel, cu aceleași mesaje. O regulă nouă apare automat în ambele locuri.
8. Valoarea unui `<input type="file">` nu se poate stabili din stare (codul nu poate alege un fișier în locul utilizatorului). Pentru a-l goli trebuie să ajungem la elementul din pagină, iar `useRef` ne dă o referință la el.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-11 etapa-12 --stat
```

- `api/`:
  - `src/common/csv.ts` (cu testul lui) și `src/common/logging.interceptor.ts` (cu testul lui), înregistrat în `main.ts`;
  - ruta `GET /api/catalog/export` (`StreamableFile`) și `exportCatalog` în `CatalogService`; `findCatalog` întoarce și `cod_disciplina`;
  - ruta `POST /api/studenti/import` (`FileInterceptor`), `src/students/student-import.ts` (cu testul lui), `createMany` în `StudentsService`;
  - pachetul `@types/multer` și `"multer"` în `tsconfig.json`; testul `test/import-export.e2e-spec.ts`;
- `web/`:
  - `downloadFile`, `sendForm`, `importStudents` în `api.ts`; `save-file.ts`;
  - pagina `ImportPage` (`/studenti/import`), butonul „Import CSV” în lista studenților, „Descarcă CSV” în catalog;
  - `test/fetch-mock.ts` acceptă și răspunsuri text, cu antete; testul `import-export.test.tsx`;
- `docs/exemple/studenti-noi.csv`, `tests/structura/12_import-export.test.mjs`, capturile `docs/img/12-*.png`.
