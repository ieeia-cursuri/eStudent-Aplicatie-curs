# 8. Înscrierea în anul universitar nou

## Obiectivul etapei

La începutul anului universitar, secretariatul înscrie studenții în grupele noi. Apare pagina **Înscrieri**: se alege anul și grupa, se văd studenții înscriși, iar butonul „Înscrie studenți...” deschide o **fereastră de dialog** în care se bifează studenții de înscris. Pe server învățăm **tranzacțiile**: o listă de înscrieri se salvează în întregime sau deloc. Învățăm și **tipurile mapate** (`PickType`), care construiesc un DTO din altul. În interfață învățăm **componentele reutilizabile cu `children`** și **ridicarea stării** (*lifting state up*).

## Ce trebuie să știi dinainte

- [Capitolul 5](05-formulare.md): DTO-uri, `ValidationPipe`, `PartialType`.
- [Capitolul 6](06-stergere-erori-documentatie.md): filtrul `PrismaExceptionFilter` (constrângerile bazei de date devin răspunsuri `409`), `useMutation`, invalidarea cache-ului.
- [Capitolul 7](07-catalog.md): serviciile cu reguli, listele de selecție, `Map`.
- Din etapa 0: tabela `studenti_grupe` și constrângerea `uk_stud_grupe_an`. Un student are cel mult o înscriere într-un an universitar.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - adaugi modulul `inscrieri` cu rutele `GET /api/inscrieri?grupa=&an=`, `GET /api/inscrieri/candidati?an=` și `POST /api/inscrieri`;
> - scrii înscrierea unei liste de studenți într-o tranzacție: toți sau niciunul;
> - construiești DTO-ul înscrierii cu `PickType`, dintr-un DTO cu toate câmpurile;
> - muți și salvarea catalogului (capitolul 7) într-o tranzacție;
> - construiești o fereastră de dialog reutilizabilă (`Dialog`, cu `children`) și o listă generică cu bife (`CheckList<T>`);
> - ții bifele într-un `Set<number>`, în componenta părinte (starea ridicată).

## 8.1 Tranzacții: toate sau niciuna

### Teorie

Înscrierea a trei studenți înseamnă trei comenzi `INSERT`. Ce se întâmplă dacă a doua eșuează, de exemplu pentru că studentul a fost înscris între timp în alt an (`uk_stud_grupe_an`)? Fără nicio măsură, primul student rămâne înscris, iar al treilea nu. Baza ajunge într-o stare pe care nu a cerut-o nimeni: „o parte din listă”.

O **tranzacție** grupează mai multe comenzi într-o singură unitate de lucru:

- dacă toate reușesc, rezultatul lor se păstrează împreună (`COMMIT`);
- dacă una eșuează, baza de date anulează și comenzile reușite dinainte (`ROLLBACK`), ca și cum nu s-ar fi executat nimic.

```text
   BEGIN
   INSERT studentul 4  ── reușește (vizibil doar în tranzacție)
   INSERT studentul 7  ── eșuează: uk_stud_grupe_an
   ROLLBACK            ── se anulează și înscrierea studentului 4
                          baza de date rămâne exact ca înainte
```

Aceasta este proprietatea de **atomicitate** (litera A din ACID): tranzacția este indivizibilă. Ați întâlnit-o în cursul de baze de date, cu `BEGIN`, `COMMIT` și `ROLLBACK`.

Prisma oferă **tranzacția interactivă** `$transaction(async (tx) => { ... })`. Funcția primește un client `tx`, legat de tranzacție. Toate comenzile făcute prin `tx` intră în aceeași tranzacție. Dacă funcția se termină normal, Prisma trimite `COMMIT`. Dacă aruncă o excepție, Prisma trimite `ROLLBACK` și transmite excepția mai departe.

### În proiect

Modulul nou `api/src/enrolments/`. Tipurile cererilor și răspunsurilor (`EnrolledStudent`, `Candidate`, `EnrolStudents`, `EnrolStudentsResult`) stau, ca de obicei, în `shared/src/enrolments.ts`. Înscrierea (`api/src/enrolments/enrolments.service.ts`):

```ts
// Inscrie toti studentii din lista, sau niciunul: scrierile sunt intr-o singura tranzactie.
async enrol(dto: EnrolStudentsDto): Promise<EnrolStudentsResult> {
  // Set: fiecare cheie o singura data, chiar daca a fost trimisa de doua ori
  const students = [...new Set(dto.studenti)];
  await this.checkExists(dto.pk_grupa, dto.pk_an_universitar, students);

  // $transaction: daca o scriere esueaza (de exemplu, studentul este deja inscris in acel an,
  // constrangerea uk_stud_grupe_an), PostgreSQL anuleaza si scrierile facute inainte.
  await this.prisma.$transaction(async (tx) => {
    for (const pk_student of students) {
      await tx.studenti_grupe.create({
        data: { pk_student, pk_grupa: dto.pk_grupa, pk_an_universitar: dto.pk_an_universitar },
      });
    }
  });
  return { inscrisi: students.length };
}
```

`checkExists` verifică înainte de tranzacție că grupa și anul există (altfel `404`) și că toți studenții din listă există (altfel `400`). Nu verificăm însă dinainte dacă studenții sunt deja înscriși în acel an: această regulă o păzește constrângerea `uk_stud_grupe_an` din baza de date. Eroarea ei ajunge la filtrul din capitolul 6, care primește un mesaj nou (`api/src/common/prisma-exception.filter.ts`):

```ts
const CONSTRAINT_MESSAGES: Record<string, string> = {
  ...
  // capitolul 8: inscrierile
  uk_stud_grupe_an: 'Unul dintre studenți este deja înscris în acest an universitar; nu s-a înscris niciunul',
};
```

Avertismentul din capitolul 7 se rezolvă la fel: `CatalogService.saveGrades` scrie acum adăugările, modificările și ștergerile notelor într-o singură tranzacție (`api/src/catalog/catalog.service.ts`):

```ts
// toate scrierile intr-o tranzactie (capitolul 8): se salveaza toate notele sau niciuna
await this.prisma.$transaction(async (tx) => {
  for (const c of changes.create) {
    await tx.note.create({ data: { ... } });
  }
  ...
});
```

Mai sunt două rute de citire:

- `GET /api/inscrieri?grupa=&an=`: studenții înscriși într-o grupă, într-un an;
- `GET /api/inscrieri/candidati?an=`: studenții încă neînscriși în anul dat, fiecare cu ultima grupă. Filtrul Prisma `none` înseamnă „niciuna dintre înscrierile studentului nu este în acel an”:

```ts
where: { studenti_grupe: { none: { pk_an_universitar: yearId } } },
```

> [!WARNING]
> În interiorul funcției din `$transaction` folosiți **`tx`**, nu `this.prisma`. O comandă trimisă prin `this.prisma` merge pe altă conexiune și nu face parte din tranzacție. Rămâne salvată chiar dacă tranzacția este anulată.

> [!NOTE]
> **Observație: `Set`**
> `Set<T>` este o colecție de valori **fără duplicate**: `new Set([1, 2, 2])` are două elemente. Are metodele `add`, `has`, `delete` și proprietatea `size`. `[...new Set(lista)]` este un mod scurt de a elimina duplicatele dintr-o listă: dacă cineva trimite studentul 2 de două ori, îl înscriem o singură dată și nu primim o eroare de unicitate din cauza propriei cereri.

### Rezultat

```text
LOG [RoutesResolver] EnrolmentsController {/api/inscrieri}:
LOG [RouterExplorer] Mapped {/api/inscrieri, GET} route +0ms
LOG [RouterExplorer] Mapped {/api/inscrieri/candidati, GET} route +1ms
LOG [RouterExplorer] Mapped {/api/inscrieri, POST} route +0ms
```

Studentul 4 nu este înscris în 2026-2027, dar studentul 7 (Ionel Hogaș) este. Cererea pentru amândoi este refuzată, iar studentul 4 **nu** rămâne înscris:

```text
PS> curl.exe -i -X POST http://localhost:3000/api/inscrieri -H "content-type: application/json" -d '{\"pk_grupa\":4,\"pk_an_universitar\":3,\"studenti\":[4,7]}'
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"message":"Unul dintre studenți este deja înscris în acest an universitar; nu s-a înscris niciunul","error":"Conflict","statusCode":409}
```

Cu doi studenți neînscriși:

```text
PS> curl.exe -X POST http://localhost:3000/api/inscrieri -H "content-type: application/json" -d '{\"pk_grupa\":4,\"pk_an_universitar\":3,\"studenti\":[4,6]}'
{"inscrisi":2}
PS> curl.exe "http://localhost:3000/api/inscrieri?grupa=4&an=3"
[{"pk_student_grupa":45,"pk_student":4,"nume_student":"Burlacu","prenume_student":"Lucian"},{"pk_student_grupa":46,"pk_student":6,"nume_student":"Condurache","prenume_student":"George"},{"pk_student_grupa":32,"pk_student":8,"nume_student":"Iacob","prenume_student":"Adelina"}]
```

> [!WARNING]
> Cheile noi sunt 45 și 46, deși tabela avea mai puține înscrieri. Încercările anulate (de exemplu cea cu studenții 4 și 7) au consumat și ele valori din generatorul cheii (`generated by default as identity`). Un `ROLLBACK` nu dă înapoi aceste valori: generatoarele de chei nu fac parte din tranzacție, ca să nu blocheze alte cereri. „Golurile” din numerotarea cheilor sunt normale și nu trebuie „reparate”.

## 8.2 DTO-uri derivate: `PickType`

### Teorie

În capitolul 5, `UpdateStudentDto` a fost construit din `CreateStudentDto` cu `PartialType`: aceleași câmpuri, toate opționale. NestJS are și alte **tipuri mapate** (*mapped types*), care construiesc o clasă DTO nouă dintr-una existentă. Clasa nouă păstrează regulile de validare și descrierea pentru Swagger:

| Funcția | Rezultatul |
|---|---|
| `PartialType(A)` | toate câmpurile lui `A`, opționale |
| `PickType(A, ['x', 'y'])` | doar câmpurile `x` și `y` ale lui `A` |
| `OmitType(A, ['x'])` | toate câmpurile lui `A`, fără `x` |
| `IntersectionType(A, B)` | câmpurile lui `A` și ale lui `B` |

Astfel, o regulă (de exemplu, „grupa este o cheie, un întreg pozitiv”) se scrie o singură dată, iar DTO-urile care o folosesc nu se pot „despărți” în timp.

### În proiect

`api/src/enrolments/dto/student-group.dto.ts` descrie o linie din `studenti_grupe`:

```ts
export class StudentGroupDto {
  @Min(1)
  @IsInt({ message: 'Studentul se dă prin cheia lui (număr întreg)' })
  pk_student!: number;

  @Min(1)
  @IsInt({ message: 'Grupa se dă prin cheia ei (număr întreg)' })
  pk_grupa!: number;

  @Min(1)
  @IsInt({ message: 'Anul universitar se dă prin cheia lui (număr întreg)' })
  pk_an_universitar!: number;
}
```

Înscrierea mai multor studenți ia din el grupa și anul și adaugă lista (`api/src/enrolments/dto/enrol-students.dto.ts`):

```ts
export class EnrolStudentsDto
  extends PickType(StudentGroupDto, ['pk_grupa', 'pk_an_universitar'])
  implements EnrolStudents
{
  @IsInt({ each: true, message: 'Studenții se dau prin cheile lor (numere întregi)' })
  @ArrayNotEmpty({ message: 'Alegeți cel puțin un student' })
  @IsArray()
  studenti!: number[];
}
```

O clasă poate și să moștenească (`extends`), și să implementeze (`implements`): câmpurile `pk_grupa` și `pk_an_universitar` vin din `PickType`, `studenti` este scris aici, iar `implements EnrolStudents` verifică forma rezultată.

`{ each: true }` aplică regula fiecărui element al listei. `PickType` se importă din `@nestjs/swagger`, ca `PartialType` din capitolul 6, ca documentația API-ului să cunoască și câmpurile moștenite.

> [!NOTE]
> **Observație: `extends` cu o funcție**
> `PickType(StudentGroupDto, [...])` nu este o clasă scrisă de noi. Este o **funcție care întoarce o clasă**, construită în timpul rulării, cu câmpurile și decoratorii aleși. `extends` acceptă orice expresie care produce o clasă, deci `EnrolStudentsDto` moștenește câmpurile și regulile lor ca de la o clasă obișnuită. Lista `['pk_grupa', 'pk_an_universitar']` este verificată de TypeScript: un nume de câmp greșit este o eroare de compilare.

### Rezultat

O listă goală și un an lipsă sunt oprite de reguli, inclusiv de cele moștenite:

```text
PS> curl.exe -X POST http://localhost:3000/api/inscrieri -H "content-type: application/json" -d '{\"pk_grupa\":4,\"studenti\":[]}'
{"message":["Alegeți cel puțin un student","Anul universitar se dă prin cheia lui (număr întreg)"],"error":"Bad Request","statusCode":400}
```

În Swagger (`/api/docs`), schema `EnrolStudentsDto` are câmpurile `pk_grupa`, `pk_an_universitar` și `studenti`.

## 8.3 Componente reutilizabile cu `children`

### Teorie

O fereastră de dialog are aceeași formă oriunde apare: un fundal întunecat peste pagină, un chenar cu titlu, conținutul, butoanele de jos. Se închide cu Escape sau cu un clic pe fundal. Doar **conținutul** diferă. React permite ca o componentă să primească alte elemente ca prop: tot ce se scrie între `<Dialog>` și `</Dialog>` ajunge în prop-ul special **`children`**.

```tsx
<Dialog title="Înscriere în grupa 6401" onClose={close}>
  <p>orice conținut</p>      {/* acesta este children */}
</Dialog>
```

Componenta `Dialog` nu știe nimic despre studenți sau înscrieri: o putem refolosi pentru orice fereastră. Același tipar l-am folosit, fără să-l numim, la `Layout` (capitolul 3). Acolo locul conținutului era `<Outlet />`.

### În proiect

`web/src/components/Dialog.tsx`:

```tsx
interface DialogProps {
  title: string
  onClose: () => void
  // children: ce scrie parintele intre <Dialog> si </Dialog> (continutul ferestrei)
  children: ReactNode
  // butoanele de jos; tot elemente React, date de parinte
  actions?: ReactNode
}

export function Dialog({ title, onClose, children, actions }: DialogProps) {
  const titleId = useId() // un id unic, pentru legatura dintre fereastra si titlul ei

  // tasta Escape inchide fereastra
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey) // curatenie la inchidere
  }, [onClose])

  return (
    // un clic pe fundal inchide fereastra; un clic in fereastra nu ajunge la fundal
    <div className="fundal" onClick={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}>
        <h2 id={titleId}>{title}</h2>
        <div className="continut">{children}</div>
        {actions && <div className="actiuni">{actions}</div>}
      </div>
    </div>
  )
}
```

- `role="dialog"` și `aria-labelledby` spun cititoarelor de ecran că elementul este o fereastră de dialog și care îi este titlul;
- funcția întoarsă din `useEffect` se execută când fereastra dispare: scoate ascultătorul tastei Escape, altfel s-ar aduna câte unul la fiecare deschidere;
- `e.stopPropagation()` oprește „urcarea” clicului: un clic în fereastră nu ajunge și la fundal, deci nu o închide.

Pagina `web/src/pages/EnrolmentsPage.tsx` are aceleași liste de selecție ca pagina Catalog (anul și grupa, păstrate în adresă) și tabelul studenților înscriși. Fereastra apare doar cât timp este deschisă:

```tsx
{dialogOpen && (
  <EnrolDialog group={group} groupCode={groupCode} year={year} yearCode={yearCode}
    onClose={() => setDialogOpen(false)}
    onEnrolled={(count) => {
      setDialogOpen(false)
      setMessage(`S-au înscris ${count} studenți în grupa ${groupCode}.`)
    }}
  />
)}
```

`web/src/components/EnrolDialog.tsx` folosește `Dialog` și îi dă conținutul (lista studenților) și butoanele:

```tsx
<Dialog
  title={`Înscriere în grupa ${groupCode}, anul universitar ${yearCode}`}
  onClose={onClose}
  actions={
    <>
      <button type="button" className="secundar" onClick={onClose}>Renunță</button>
      <button type="button" disabled={selected.size === 0 || enrol.isPending} onClick={() => enrol.mutate()}>
        {enrol.isPending ? 'Se înscriu...' : `Înscrie (${selected.size})`}
      </button>
    </>
  }
>
  {enrol.error && <p className="eroare">{enrol.error.message}</p>}
  ...
  <CheckList items={all} getKey={(c) => c.pk_student} renderItem={...} selected={selected} onChange={setSelected} />
</Dialog>
```

Meniul și pagina de start primesc legătura „Înscrieri”.

> [!NOTE]
> **Observație: `ReactNode`**
> `ReactNode` este tipul a „orice se poate desena”: un element JSX, un text, un număr, `null`, `undefined` sau o listă de astfel de valori. Este tipul potrivit pentru `children` și pentru alte props care primesc conținut (aici `actions`).

### Rezultat

Grupa 6403 în 2025-2026:

![Pagina Înscrieri: grupa 6403 în 2025-2026](img/08-inscrieri.png)

Grupa 6401 în 2026-2027 nu are încă studenți. Fereastra arată studenții neînscriși în acel an, fiecare cu ultima lui grupă. Am bifat trei foști studenți ai grupei 6401:

![Fereastra de dialog, cu trei studenți bifați](img/08-dialog.png)

## 8.4 Ridicarea stării și componente generice

### Teorie

Bifele sunt **stare**: se schimbă la fiecare clic. Unde le ținem? Le folosesc trei locuri: lista (fiecare căsuță bifată sau nu), legăturile „Toți” și „Niciunul” și butonul „Înscrie (3)”. Dacă lista și-ar ține singură bifele, butonul nu ar ști câte sunt.

Regula React: starea folosită de mai multe componente se **ridică** (*lifting state up*) în cel mai apropiat părinte comun. Părintele o ține și o dă în jos prin props (`selected`). Copiii anunță schimbările prin funcții primite tot prin props (`onChange`). Datele circulă într-un singur sens:

```text
EnrolDialog        selected: Set<number>  (starea)
├── „Toți” / „Niciunul”   setSelected(...)
├── CheckList            primește selected, anunță onChange(next)
└── „Înscrie (N)”        citește selected.size
```

Aceeași idee apare și între pagină și fereastră. Fereastra nu știe să afișeze mesajul de succes, deci anunță pagina prin `onEnrolled(count)`. Pagina ține mesajul și închide fereastra.

O componentă care nu își ține starea, ci o primește, poate fi și **generică**: `CheckList` nu are nevoie să știe ce bifează. Primește elementele de un tip oarecare `T` și două funcții: cum se află cheia unui element și cum se desenează.

### În proiect

`web/src/components/CheckList.tsx`:

```tsx
// T este tipul elementelor listei: studenti, discipline sau orice altceva.
interface CheckListProps<T> {
  items: T[]
  getKey: (item: T) => number
  renderItem: (item: T) => ReactNode
  // starea (elementele bifate) nu este a listei: o tine parintele si o primeste aici
  selected: Set<number>
  onChange: (selected: Set<number>) => void
}

export function CheckList<T>({ items, getKey, renderItem, selected, onChange }: CheckListProps<T>) {
  function toggle(key: number) {
    const next = new Set(selected) // o copie: starea React nu se modifica pe loc
    if (next.has(key)) next.delete(key)
    else next.add(key)
    onChange(next)
  }
  ...
          <input type="checkbox" checked={selected.has(key)} onChange={() => toggle(key)} />
  ...
}
```

Starea stă în `EnrolDialog`:

```tsx
// starea ridicata: studentii bifati stau aici, nu in CheckList, pentru ca ii folosesc
// si lista (bifele), si butoanele "Toți"/"Niciunul", si butonul "Înscrie (N)"
const [selected, setSelected] = useState<Set<number>>(() => new Set())
...
<button type="button" className="legatura" onClick={() => setSelected(new Set(all.map((c) => c.pk_student)))}>Toți</button>
```

La trimitere, `[...selected]` transformă colecția în lista cerută de server. După succes, `EnrolDialog` invalidează cheile `['inscrieri']`, `['candidati']`, `['catalog']` și `['student']`: lista grupei, lista candidaților, catalogul și fișele studenților se citesc din nou.

> [!NOTE]
> **Observație: generice (`<T>`)**
> Un **tip generic** este un tip cu un parametru. `CheckList<T>` funcționează pentru orice `T`, dar leagă tipurile între ele: dacă `items` este `Candidate[]`, atunci `getKey` și `renderItem` primesc un `Candidate`, iar în `renderItem` editorul știe că `c.nume_student` există. TypeScript **deduce** singur `T` din `items`, deci scriem `<CheckList items={all} ... />`, fără `<Candidate>`. Am folosit deja generice fără să le scriem: `useState<Set<number>>`, `Map<number, string>`, `Page<T>` (capitolul 3), `getJson<T>` (capitolul 2).

> [!NOTE]
> **Observație: `useState(() => new Set())`**
> Valoarea inițială dată ca **funcție** se calculează o singură dată, la prima desenare. Scris `useState(new Set())`, un `Set` nou s-ar construi la fiecare desenare și ar fi aruncat imediat. Nu este o greșeală, dar este muncă inutilă.

### Rezultat

După „Înscrie (3)”, fereastra se închide, iar pagina arată mesajul și lista nouă:

![Trei studenți înscriși în grupa 6401](img/08-inscriere-reusita.png)

Ce se întâmplă dacă, între deschiderea ferestrei și trimitere, o colegă a înscris deja unul dintre studenții bifați? Pentru captură, am simulat-o cu o cerere separată, care l-a înscris pe Ionuț Chiriac în grupa 6401. Serverul refuză toată lista, iar fereastra rămâne deschisă, cu mesajul serverului deasupra listei:

![Înscriere refuzată: unul dintre studenți fusese înscris între timp](img/08-inscriere-refuzata.png)

Lucian Burlacu, primul din listă, nu a rămas înscris: tranzacția a anulat și înscrierea lui. (Pentru capturi, autorul a șters apoi înscrierile din baza de lucru, ca datele să rămână cele din `baza-si-teste/sql/02_date.sql`.)

## Rulează și verifică

Din folderul proiectului:

```powershell
docker compose up -d db
npm run start:dev -w api
```

În altă fereastră, tot din folderul proiectului:

```powershell
npm run dev -w web
```

Verificați:

- La pornirea serverului, jurnalul arată cele trei rute ale `EnrolmentsController` (rezultatul din 8.1).
- `http://localhost:5173/inscrieri`, anul 2025-2026 și grupa 6403: tabelul studenților înscriși (prima captură din 8.3).
- Anul 2026-2027, grupa 6401, apoi „Înscrie studenți...”: fereastra cu studenții neînscriși, fiecare cu ultima grupă (a doua captură din 8.3). „Toți” și „Niciunul” schimbă bifele și numărul de pe buton; Escape sau un clic pe fundal închid fereastra.
- Bifați câțiva studenți și înscrieți-i: fereastra se închide, iar pagina arată mesajul și lista nouă (prima captură din 8.4). Deschideți fișa unuia dintre ei: apare anul 2026-2027, încă fără note.
- Cererea `curl` cu studenții 4 și 7 din 8.1: `409 Conflict`, cu mesajul din 8.1. Cu `curl.exe "http://localhost:3000/api/inscrieri?grupa=4&an=3"`, verificați că celălalt student din cerere nu a fost înscris.
- Cererea cu lista goală și fără an din 8.2: `400`, cu ambele mesaje. În `http://localhost:5173/api/docs`, schema `EnrolStudentsDto` are câmpurile `pk_grupa`, `pk_an_universitar` și `studenti`.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| după un `409`, primii studenți din listă rămân totuși înscriși | scrierile din `$transaction` folosesc `this.prisma` în loc de `tx` |
| bifa se schimbă în listă, dar butonul arată tot „Înscrie (0)” | `CheckList` își ține singură bifele (`useState` în copil); starea trebuie ridicată în părinte |
| clicul pe o căsuță nu o bifează | `selected.add(key)` modifică același `Set`; React vede același obiect și nu redesenează. Se creează un `Set` nou |
| fereastra se închide la orice clic în ea | lipsește `e.stopPropagation()` pe chenarul ferestrei |
| după fiecare deschidere a ferestrei rămâne încă un ascultător pentru Escape (vizibil în DevTools, la *Event Listeners*) | `useEffect` nu întoarce funcția care scoate ascultătorul |
| `EnrolStudentsDto` nu validează `pk_grupa` | `PickType` a fost importat din alt pachet sau câmpul lipsește din listă |

## Lucrează singur

Pornind de la `etapa-08`:

1. Pe pagina Înscrieri, adăugați lângă fiecare student înscris un buton „Retrage”, care șterge înscrierea (`DELETE /api/inscrieri/:id`). O înscriere care are note nu se poate șterge (constrângerea `fk_note_stud_grupa`): afișați mesajul serverului. Refolosiți `Dialog` pentru confirmare, în locul lui `window.confirm`.
2. Pregătiți capitolul 9: scrieți `baza-si-teste/sql/04_utilizatori.sql`, cu tabela `utilizatori` (cheie, nume de utilizator unic, parola criptată, rol) și un utilizator de laborator, apoi ruta `POST /api/autentificare`, care verifică numele și parola. Codul etapei următoare folosește pentru parole și tokenuri pachete noi, explicate în capitolul 9, secțiunea 9.1; instalați-le întâi, din rădăcină: `npm install bcryptjs @nestjs/jwt -w api`. Verificați pornind aplicația (`POST /api/autentificare` cu numele și parola corecte răspunde `200`, iar cu o parolă greșită, `401`) și comparați cu soluția: `git diff etapa-08 etapa-09 -- sql api/src web/src shared`.

## Întrebări de verificare

1. Ce înseamnă că o tranzacție este atomică? Dați un exemplu din proiect.
2. De ce, în funcția dată lui `$transaction`, scrierile folosesc `tx` și nu `this.prisma`?
3. De ce serverul nu verifică dinainte, în cod, dacă studenții sunt deja înscriși în acel an?
4. Ce face `PickType` și ce avantaj are față de scrierea din nou a câmpurilor?
5. Ce este `children` și de ce face `Dialog` reutilizabil?
6. De ce bifele stau în `EnrolDialog` și nu în `CheckList`?
7. Ce câștigăm declarând `CheckList` cu un parametru de tip `<T>`?

<details>
<summary>Răspunsuri</summary>

1. Comenzile ei se execută toate sau niciuna: dacă una eșuează, baza de date le anulează și pe cele reușite dinainte. În proiect: înscrierea unei liste de studenți. Dacă unul este deja înscris în acel an, nu rămâne înscris niciunul. La fel, salvarea catalogului scrie toate notele sau niciuna.
2. `tx` este clientul legat de tranzacție. Comenzile trimise prin el sunt anulate la `ROLLBACK`. `this.prisma` trimite comanda pe altă conexiune, în afara tranzacției: ea rămâne salvată chiar dacă tranzacția este anulată.
3. Baza de date păzește deja regula prin constrângerea `uk_stud_grupe_an`, iar o verificare în cod ar putea fi depășită: între verificare și scriere, altcineva poate înscrie același student (exact situația din captura cu refuzul). Constrângerea, împreună cu tranzacția, garantează regula în orice situație. Filtrul din capitolul 6 transformă eroarea într-un mesaj clar.
4. Construiește o clasă DTO nouă doar cu câmpurile alese dintr-o clasă existentă, cu regulile de validare și descrierea Swagger ale acestora. Regulile se scriu o singură dată; dacă se schimbă în `StudentGroupDto`, se schimbă și în `EnrolStudentsDto`.
5. `children` este conținutul scris între eticheta de deschidere și cea de închidere a componentei. `Dialog` se ocupă doar de cadru (fundal, titlu, Escape, butoane), iar conținutul îl dă componenta care îl folosește. Astfel, aceeași fereastră poate conține orice.
6. Pentru că le folosesc mai multe componente: lista, legăturile „Toți”/„Niciunul” și butonul „Înscrie (N)”. Starea comună stă în cel mai apropiat părinte comun și coboară prin props; copiii anunță schimbările prin `onChange`.
7. Lista funcționează pentru orice fel de elemente (studenți, discipline, grupe), fără să-și piardă tipurile: TypeScript știe că `renderItem` primește același tip ca elementele din `items` și semnalează o greșeală de câmp la compilare.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-07 etapa-08 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 20 files changed, 588 insertions(+), 26 deletions(-)
```

Pe scurt:

- `shared/`: tipurile înscrierilor (`shared/src/enrolments.ts`);
- `api/`:
  - modulul `src/enrolments/`: controler, serviciu cu `$transaction`, DTO-urile `StudentGroupDto` și `EnrolStudentsDto` (`PickType`);
  - salvarea catalogului într-o tranzacție;
  - mesajul pentru `uk_stud_grupe_an` în filtrul erorilor.
- `web/`:
  - pagina `EnrolmentsPage` și componentele `Dialog`, `CheckList` și `EnrolDialog`;
  - `enrolStudents` în `api.ts`;
  - legătura „Înscrieri” în meniu și pe pagina de start, stilurile ferestrei.
