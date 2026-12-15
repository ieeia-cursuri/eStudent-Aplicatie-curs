# 4. Fișa studentului: situația școlară

## Obiectivul etapei

Fiecare nume din lista studenților devine o legătură spre **fișa studentului**: datele personale și, pentru fiecare an universitar, grupa, notele, **media ponderată** cu creditele și creditele obținute. Pe server învățăm **parametrii de rută** (`/api/studenti/8`), **excepțiile HTTP** (`404 Not Found`) și **relațiile Prisma** (`include`); în interfață învățăm `useParams` și cum se **compune** o pagină din componente mai mici, cu **afișare condiționată**.

## Ce trebuie să știi dinainte

- [Capitolul 2](02-structura-facultatii.md): serviciile, Prisma `findMany`; `useState`, `useEffect`, `getJson`.
- [Capitolul 3](03-lista-studentilor.md): `@Query` și pipe-urile, `ParseIntPipe`; React Router (`Routes`, `Link`), funcția de curățare a efectului.
- Din cursul de baze de date (opțional): tabelele `studenti_grupe` și `note`, legate prin chei străine.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - adaugi ruta `GET /api/studenti/:id`, care răspunde cu `404` pentru un student inexistent;
> - citești studentul împreună cu înscrierile, grupele și notele lui, cu o singură interogare Prisma;
> - calculezi media ponderată într-o funcție separată, ușor de citit și de verificat;
> - adaugi pagina `/studenti/:id`, compusă din componentele `StudentInfo` și `EnrollmentCard`.

## 4.1 Parametrii de rută și excepțiile HTTP

### Teorie

În capitolul 3, parametrii de interogare (`?pagina=2`) spuneau *cum* vrem o listă. Când vrem **o singură** resursă, identificatorul ei face parte din cale:

```text
GET /api/studenti          lista studenților
GET /api/studenti/8        studentul cu cheia 8
```

În NestJS, partea variabilă a căii se scrie cu `:` în decorator (`@Get(':id')`) și se citește cu **`@Param('id')`**. Ca orice valoare din adresă, sosește ca text; o transformăm în număr cu `ParseIntPipe`, cunoscut din capitolul 3.

Dacă studentul nu există, răspunsul corect este **`404 Not Found`**, nu `200` cu un corp gol. NestJS are câte o clasă de excepție pentru codurile HTTP uzuale: `BadRequestException` (400), `NotFoundException` (404), `ConflictException` (409), `ForbiddenException` (403) etc. O excepție aruncată oriunde (în controler sau în serviciu) este transformată de NestJS într-un răspuns JSON cu codul potrivit.

### În proiect

În `api/src/students/students.controller.ts`, o metodă nouă:

```ts
// GET /api/studenti/7: ":id" este un parametru de ruta, o parte variabila a caii
@Get(':id')
findOne(@Param('id', ParseIntPipe) id: number) {
  return this.students.findOne(id);
}
```

În serviciu, după interogare (4.2):

```ts
if (!student) {
  // Nest transforma exceptia in raspunsul 404 Not Found
  throw new NotFoundException(`Studentul ${id} nu exista`);
}
```

Excepția se aruncă din serviciu: serviciul știe că studentul lipsește, iar controlerul rămâne scurt.

### Rezultat

```text
LOG [RouterExplorer] Mapped {/api/studenti, GET} route +2ms
LOG [RouterExplorer] Mapped {/api/studenti/:id, GET} route +1ms
```

```text
PS> curl.exe http://localhost:3000/api/studenti/999
{"message":"Studentul 999 nu exista","error":"Not Found","statusCode":404}
```

`/api/studenti/abc` dă `400 Bad Request`, din `ParseIntPipe`.

## 4.2 Relațiile Prisma: `include`

### Teorie

Fișa studentului are nevoie de date din cinci tabele:

```text
studenti ─< studenti_grupe >─ grupe ─ specializari, ani_studiu
                │         └── ani_universitari
                └─< note >─ discipline
```

În SQL am scrie o interogare cu mai multe `JOIN`-uri, iar rezultatul ar fi un tabel „plat”, cu datele studentului repetate pe fiecare linie. Prisma folosește **câmpurile de relație** din schemă (capitolul 2: `studenti_grupe`, `grupe`, `note` ...) și întoarce un **obiect imbricat**: studentul are o listă de înscrieri, fiecare înscriere are grupa și o listă de note, fiecare notă are disciplina.

Opțiunea **`include`** spune ce relații să aducă, pe oricâte niveluri. Fiecare nivel poate avea propriile `orderBy`, `where`, `select`.

### În proiect

`api/src/students/students.service.ts`, metoda `findOne`:

```ts
// Fisa unui student: datele lui si inscrierile pe ani, fiecare cu grupa si notele.
// include = aduce si liniile din tabelele legate (relatiile din schema Prisma).
async findOne(id: number) {
  const student = await this.prisma.studenti.findUnique({
    where: { pk_student: id },
    include: {
      studenti_grupe: {
        orderBy: { ani_universitari: { cod_an_universitar: 'asc' } },
        include: {
          ani_universitari: true,
          grupe: { include: { specializari: true, ani_studiu: true } },
          note: {
            orderBy: [{ discipline: { semestru: 'asc' } }, { discipline: { denumire_disciplina: 'asc' } }],
            include: { discipline: true },
          },
        },
      },
    },
  });
  ...
}
```

- `findUnique` caută după o cheie unică și întoarce un obiect sau `null`;
- `ani_universitari: true` înseamnă „adu linia legată, cu toate coloanele”;
- înscrierile sunt ordonate după anul universitar, iar notele după semestru și denumire. Ordonarea se poate face după o coloană din tabela legată (`discipline: { semestru: 'asc' }`).

Prisma scrie singur interogările SQL necesare și construiește obiectul imbricat. Tipul rezultatului este dedus din `include`: editorul știe că `student.studenti_grupe[0].grupe.cod_grupa` este un `string`.

### Rezultat

Răspunsul pentru Ioana Andrieș (doar primul an, pentru scurtime; răspunsul real are două înscrieri):

```json
{
  "pk_student": 1,
  "nume_student": "Andrieș",
  "prenume_student": "Ioana",
  "nr_matricol": 1001,
  "data_nasterii": "2004-03-12T00:00:00.000Z",
  "email": "ioana.andries@student.exemplu.ro",
  "studenti_grupe": [
    {
      "pk_student_grupa": 1,
      "pk_student": 1,
      "pk_grupa": 1,
      "pk_an_universitar": 1,
      "ani_universitari": { "pk_an_universitar": 1, "cod_an_universitar": "2024-2025", ... },
      "grupe": {
        "pk_grupa": 1,
        "cod_grupa": "6301",
        ...
        "specializari": { "pk_specializare": 2, "cod_specializare": "IAIE", ... },
        "ani_studiu": { "pk_an_studiu": 3, "cod_an_studiu": "3", "descriere_an_studiu": "Anul III" }
      },
      "note": [
        {
          "pk_nota": 1,
          "nota": 9,
          "data_examen": "2025-01-20T00:00:00.000Z",
          "discipline": { "cod_disciplina": "POO", "denumire_disciplina": "Programare orientată pe obiecte", "semestru": 1, "credite": 5, ... }
        },
        {
          "pk_nota": 2,
          "nota": 10,
          "data_examen": "2025-06-10T00:00:00.000Z",
          "discipline": { "cod_disciplina": "RC", "denumire_disciplina": "Rețele de calculatoare", "semestru": 2, "credite": 4, ... }
        }
      ],
      "media_ponderata": 9.44,
      "credite_obtinute": 9
    }
  ]
}
```

Datele calendaristice (`date` în PostgreSQL) devin în JSON texte în formatul ISO 8601: `"2004-03-12T00:00:00.000Z"`. Ultimele două câmpuri nu vin din baza de date: le calculează serverul (4.3).

> [!TIP]
> `include` aduce toate coloanele tabelelor legate. Când răspunsul devine mare, se poate folosi `select` pe fiecare nivel, ca în capitolul 3. Aici am păstrat `include`, mai ușor de citit.

## 4.3 Calculele în funcții separate: media ponderată

### Teorie

**Media ponderată** cu creditele dă o pondere mai mare disciplinelor cu mai multe credite:

```text
media ponderată = Σ (nota × credite) / Σ credite

POO: nota 9, 5 credite;  RC: nota 10, 4 credite
(9 × 5 + 10 × 4) / (5 + 4) = 85 / 9 = 9,44      (media aritmetică ar fi 9,50)
```

**Creditele obținute** sunt suma creditelor disciplinelor promovate (nota cel puțin 5).

Un calcul ca acesta îl punem într-o **funcție pură**: rezultatul depinde doar de argumente, iar funcția nu citește baza de date și nu modifică nimic în afara ei. O funcție pură se înțelege ușor și se poate verifica separat, fără NestJS și fără bază de date (în capitolul 14 o verificăm cu un test automat).

### În proiect

`api/src/students/average.ts`:

```ts
// Ce ne trebuie dintr-o nota pentru calcule: valoarea si creditele disciplinei
export interface GradeCredits {
  nota: number;
  credite: number;
}

// Media ponderata cu creditele: suma(nota x credite) / suma(credite), rotunjita la 2 zecimale.
// null daca nu exista note (sau toate disciplinele au 0 credite).
export function weightedAverage(grades: GradeCredits[]): number | null {
  const credits = grades.reduce((sum, g) => sum + g.credite, 0);
  if (credits === 0) return null;
  const points = grades.reduce((sum, g) => sum + g.nota * g.credite, 0);
  return Math.round((points / credits) * 100) / 100;
}

// Creditele obtinute: doar disciplinele promovate (nota cel putin 5)
export function earnedCredits(grades: GradeCredits[]): number {
  return grades.filter((g) => g.nota >= 5).reduce((sum, g) => sum + g.credite, 0);
}
```

Serviciul le aplică fiecărei înscrieri, după interogare:

```ts
// pentru fiecare an: media ponderata si creditele obtinute
// "...inscriere" copiaza toate campurile inscrierii, apoi adaugam doua campuri noi
const inscrieri = student.studenti_grupe.map((inscriere) => {
  const grades = inscriere.note.map((n) => ({ nota: n.nota, credite: n.discipline.credite }));
  return { ...inscriere, media_ponderata: weightedAverage(grades), credite_obtinute: earnedCredits(grades) };
});
return { ...student, studenti_grupe: inscrieri };
```

> [!NOTE]
> **Observație: `reduce`**
> `lista.reduce((acumulator, element) => ..., valoareInitiala)` parcurge lista și „strânge” elementele într-o singură valoare. Pentru suma creditelor, acumulatorul pornește de la `0`, iar la fiecare element se adună `g.credite`. Este echivalentul unei bucle `for` cu o variabilă `sum`, scris într-o singură expresie.

> [!NOTE]
> **Observație: operatorul `...` (spread)**
> `{ ...inscriere, media_ponderata: 9.44 }` creează un obiect **nou**, cu toate câmpurile lui `inscriere`, plus câmpul `media_ponderata`. Obiectul original nu se modifică. La fel, `[...lista, element]` creează o listă nouă. Vom folosi des această formă în React, unde starea nu se modifică pe loc.

### Rezultat

În răspunsul de mai sus: `"media_ponderata": 9.44`, `"credite_obtinute": 9`. Pentru Adelina Iacob, în 2025-2026 (două note de 4): media 4, 0 credite obținute; în 2026-2027 (reînscrisă, fără note): media `null`.

## 4.4 Parametrii de rută în interfață: `useParams`

### Teorie

Și React Router are parametri de rută, scriși la fel: `<Route path="studenti/:id" ...>` se potrivește cu `/studenti/8`, `/studenti/15` etc. Componenta paginii citește valoarea cu hook-ul **`useParams()`**, care întoarce un obiect cu parametrii: `{ id: '8' }`. Valoarea este tot un text.

### În proiect

O rută nouă în `web/src/App.tsx`:

```tsx
<Route path="studenti" element={<StudentsPage />} />
<Route path="studenti/:id" element={<StudentPage />} />
```

În listă (`StudentsPage.tsx`), numele devine legătură spre fișă:

```tsx
<td>
  <Link to={`/studenti/${s.pk_student}`}>{s.nume_student}</Link>
</td>
```

Pagina fișei (`web/src/pages/StudentPage.tsx`) cere studentul din adresă:

```tsx
export function StudentPage() {
  // parametrul de ruta ":id" din adresa /studenti/8
  const { id } = useParams()
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let ignore = false
    getJson<StudentDetail>(`/api/studenti/${id}`)
      .then((s) => {
        if (!ignore) setStudent(s)
      })
      .catch((e: Error) => {
        if (!ignore) setError(e.message)
      })
    return () => {
      ignore = true
    }
  }, [id])
  ...
```

Efectul depinde de `id`: dacă adresa se schimbă de la `/studenti/8` la `/studenti/9`, React nu creează altă pagină, ci rulează efectul din nou, cu noul `id`.

### Rezultat

Clic pe „Iacob” în listă: adresa devine `/studenti/8`, iar fișa se încarcă (captura din 4.5).

## 4.5 Compunerea componentelor și afișarea condiționată

### Teorie

O pagină mare, scrisă într-o singură componentă, devine greu de citit. O împărțim în **componente mai mici**, fiecare cu o singură sarcină, care primesc datele prin props:

```text
StudentPage                 cere datele, tratează încărcarea și erorile
├── StudentInfo             datele personale
└── EnrollmentCard × N      un an universitar: grupa, tabelul notelor, media
```

Fiecare componentă afișează diferit în funcție de date (**afișare condiționată**). În JSX avem trei forme:

| Forma | Când o folosim |
|---|---|
| `{conditie && <A />}` | afișăm `A` sau nimic |
| `{conditie ? <A /> : <B />}` | afișăm `A` sau `B` |
| `if (...) return <A />` la începutul componentei | componenta întreagă arată altfel |

### În proiect

`StudentPage` alege ce afișează:

```tsx
return (
  <>
    <p className="inapoi">
      <Link to="/studenti">‹ Lista studenților</Link>
    </p>
    {/* afisarea conditionata: eroare, incarcare sau fisa */}
    {error && <p className="eroare">Nu pot încărca fișa: {error}</p>}
    {!student && !error && <p className="info">Se încarcă fișa studentului...</p>}
    {student && (
      <>
        <h1>
          {student.nume_student} {student.prenume_student}
        </h1>
        <StudentInfo student={student} />
        <h2 className="sectiune">Situația școlară</h2>
        {student.studenti_grupe.length === 0 && (
          <p className="info">Studentul nu a fost înscris în niciun an universitar.</p>
        )}
        {student.studenti_grupe.map((e) => (
          <EnrollmentCard key={e.pk_student_grupa} enrollment={e} />
        ))}
      </>
    )}
  </>
)
```

`web/src/components/StudentInfo.tsx` afișează datele personale:

```tsx
export function StudentInfo({ student }: { student: StudentDetail }) {
  // ultima inscriere (anul cel mai recent); ?. = undefined daca lista este goala
  const last = student.studenti_grupe.at(-1)
  return (
    <dl className="date-student">
      <dt>Număr matricol</dt>
      <dd>{student.nr_matricol ?? '–'}</dd>
      <dt>Data nașterii</dt>
      <dd>{formatDate(student.data_nasterii)}</dd>
      <dt>Email</dt>
      <dd>{student.email ?? '–'}</dd>
      <dt>Grupa (ultimul an)</dt>
      <dd>{last?.grupe.cod_grupa ?? 'neînscris'}</dd>
    </dl>
  )
}
```

`web/src/components/EnrollmentCard.tsx` afișează un an; tabelul apare doar dacă există note, iar notele sub 5 primesc clasa `nepromovat` (roșu):

```tsx
{grades.length === 0 ? (
  <p className="info">Nicio notă în acest an.</p>
) : (
  <table className="tabel">
    ...
    {grades.map((g) => (
      <tr key={g.pk_nota}>
        <td>{g.discipline.denumire_disciplina}</td>
        <td>{g.discipline.semestru}</td>
        <td>{g.discipline.credite}</td>
        {/* notele sub 5 sunt evidentiate */}
        <td className={g.nota < 5 ? 'nepromovat' : undefined}>{g.nota}</td>
        <td>{formatDate(g.data_examen)}</td>
      </tr>
    ))}
    ...
  </table>
)}
<p className="rezultat">
  Media ponderată: <strong>{formatAverage(enrollment.media_ponderata)}</strong> · Credite obținute:{' '}
  <strong>{enrollment.credite_obtinute}</strong>
</p>
```

Formatarea pentru afișare stă în `web/src/format.ts`: `formatDate` transformă `"2004-03-12T00:00:00.000Z"` în `12.03.2004` (folosind doar partea de dată a textului, ca fusul orar să nu mute data cu o zi), iar `formatAverage` scrie media cu virgulă zecimală (`9,44`).

Tipurile răspunsului se adaugă în pachetul comun, în `shared/src/students.ts` (și în lista dată mai departe de `web/src/api.ts`). Lista din capitolul 3 refolosește acum tipul complet al studentului, fără data nașterii:

```ts
// Un student (toate coloanele tabelei studenti), asa cum soseste in JSON
export interface Student {
  pk_student: number;
  nume_student: string;
  prenume_student: string;
  nr_matricol: number | null;
  data_nasterii: string | null; // data vine ca text: "2004-03-12T00:00:00.000Z"
  email: string | null;
}

// O linie din lista studentilor: studentul, fara data nasterii (GET /api/studenti)
export type StudentRow = Omit<Student, 'data_nasterii'>;

// Grupa unei inscrieri, cu specializarea si anul de studiu
export interface EnrollmentGroup extends Group {
  specializari: Pick<Specialization, 'cod_specializare' | 'descriere_specializare'>;
  ani_studiu: { cod_an_studiu: string; descriere_an_studiu: string | null };
}

// Fisa studentului: datele lui si inscrierile pe ani
export interface StudentDetail extends Student {
  studenti_grupe: Enrollment[];
}
```

`Group` și `Specialization` vin din `shared/src/faculty.ts` (capitolul 2), cu `import type` între fișierele pachetului comun.

> [!WARNING]
> **Tipul comun descrie JSON-ul, nu obiectele de pe server.** Pe server, Prisma întoarce datele calendaristice ca obiecte `Date`; în răspunsul JSON ele devin text, iar `StudentDetail` descrie textul (`data_nasterii: string | null`). De aceea `findOne` din serviciu nu poate promite `Promise<StudentDetail>`. Încercarea este oprită de compilator:
>
> ```text
> src/students/students.service.ts(75,26): error TS2322: Type '{ media_ponderata: number | null; ... data_inceput: Date; data_sfarsit: Date; }; ... }[]' is not assignable to type 'Enrollment[]'.
>             Type 'Date' is not assignable to type 'string'.
> ```
>
> Pe server folosim tipul comun doar acolo unde obiectul are exact forma JSON-ului (listele din capitolele 2 și 3); la fișa studentului, tipul comun rămâne promisiunea făcută paginii.

> [!NOTE]
> **Observație: `?.` și `??`**
> `last?.grupe.cod_grupa` (*optional chaining*) se citește: „dacă `last` există, ia `grupe.cod_grupa`; altfel, rezultatul este `undefined`”, fără eroare. `at(-1)` întoarce ultimul element al listei sau `undefined` pentru o listă goală. Apoi `?? 'neînscris'` înlocuiește `undefined` cu un text. Fără `?.`, pentru un student neînscris am primi eroarea `Cannot read properties of undefined (reading 'grupe')`.

> [!NOTE]
> **Observație: tipurile utilitare `Pick` și `Omit`**
> `Omit<Student, 'data_nasterii'>` este tipul `Student` **fără** câmpul `data_nasterii`. `Pick<Specialization, 'cod_specializare' | 'descriere_specializare'>` este tipul care păstrează **doar** câmpurile enumerate. Ele construiesc tipuri noi din cele existente, fără să rescriem câmpurile: dacă tipul `Student` primește un câmp nou, îl primește automat și `StudentRow`. `interface A extends B` adaugă câmpuri unui tip existent.

### Rezultat

Fișa Adelinei Iacob (`/studenti/8`): trei ani universitari, un an nepromovat (notele 4 sunt roșii) și anul curent, fără note:

![Fișa studentului: datele și situația școlară pe ani](img/04-fisa-studentului.png)

Un student fără înscrieri (`/studenti/6`):

![Fișa unui student neînscris](img/04-fara-inscrieri.png)

Un student inexistent (`/studenti/999`):

![Mesajul pentru un student inexistent](img/04-inexistent.png)

Mesajul arată codul primit (`404`), dar nu și textul trimis de server („Studentul 999 nu exista”). Îl afișăm în capitolul 6, unde tratăm erorile în toată aplicația.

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

- `http://localhost:5173/studenti`: numele sunt legături; clic pe „Iacob” deschide `/studenti/8`, cu trei ani universitari și notele 4 în roșu (captura din 4.5). Comparați fișele lui Andrieș (doi ani promovați), Iacob (un an nepromovat), Moisă și Condurache.
- `http://localhost:5173/studenti/6` (student fără înscrieri) și `http://localhost:5173/studenti/999` (student inexistent): capturile din 4.5.
- `http://localhost:5173/api/studenti/1`: răspunsul JSON din 4.2, cu `"media_ponderata": 9.44` și `"credite_obtinute": 9` în primul an.
- `curl.exe http://localhost:3000/api/studenti/999`: `404`, cu mesajul din 4.1; `/api/studenti/abc` dă `400`.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `/api/studenti/8` răspunde cu lista, nu cu studentul | lipsește `':id'` din `@Get(':id')` |
| răspunsul `200` cu corp gol pentru un student inexistent | `findUnique` a întors `null`, iar serviciul nu a aruncat `NotFoundException` |
| în răspuns lipsesc `grupe` sau `note` | lipsește relația din `include` (Prisma nu aduce relațiile dacă nu le cerem) |
| `Cannot read properties of undefined (reading 'grupe')` în browser | s-a folosit `last.grupe` în loc de `last?.grupe` pentru un student fără înscrieri |
| data nașterii apare cu o zi mai devreme | data a fost transformată cu `new Date(...)` și afișată în fusul orar local; `formatDate` folosește doar textul datei |
| media 9,50 în loc de 9,44 | s-a calculat media aritmetică, nu cea ponderată cu creditele |

## Lucrează singur

Pornind de la `etapa-04`:

1. Adăugați în fișă, sub fiecare an, numărul de discipline promovate din numărul total („2 din 2 promovate”).
2. Pregătiți capitolul 5: adăugați pe pagina listei un buton „Student nou” care duce la `/studenti/nou`, cu un formular (nume, prenume, număr matricol, data nașterii, email) trimis la `POST /api/studenti`. Serverul refuză datele greșite cu `400`. Verificați pornind aplicația (un student nou, cu date corecte, apare în listă și i se deschide fișa; un formular trimis gol primește mesajele serverului) și comparați cu soluția: `git diff etapa-04 etapa-05 -- api/src web/src shared`. Codul etapei următoare folosește, pentru validare, pachete noi, explicate în capitolul 5, secțiunea 5.2; instalați-le întâi, din rădăcină: `npm install class-validator@0.15 class-transformer@0.5 @nestjs/mapped-types@12 -w api`.

## Întrebări de verificare

1. Când folosim un parametru de rută și când un parametru de interogare?
2. De ce `findOne` aruncă `NotFoundException` în loc să întoarcă `null`?
3. Ce face `include` în Prisma? Ce ar conține răspunsul fără el?
4. De ce media ponderată este calculată într-o funcție separată, în `average.ts`?
5. Ce întoarce `useParams()` pentru adresa `/studenti/15`?
6. Ce înseamnă `last?.grupe.cod_grupa ?? 'neînscris'`?

<details>
<summary>Răspunsuri</summary>

1. Parametrul de rută identifică o resursă anume (`/api/studenti/8`: studentul 8). Parametrii de interogare modifică felul în care primim o resursă sau o listă (filtru, pagină, ordine) și sunt de obicei opționali.
2. Pentru ca clientul să primească un răspuns HTTP corect (`404 Not Found`, cu un mesaj), din care știe exact ce s-a întâmplat. Un `200` cu corp gol ar fi ambiguu.
3. Aduce, împreună cu linia principală, liniile din tabelele legate prin relații (înscrierile, grupele, notele, disciplinele), ca obiecte imbricate. Fără `include`, răspunsul ar avea doar coloanele tabelei `studenti`.
4. Pentru că este o funcție pură: nu depinde de baza de date sau de NestJS, se înțelege ușor și se poate verifica separat (în capitolul 14, cu un test automat scurt). Serviciul doar o apelează.
5. Obiectul `{ id: '15' }`; valoarea este un text, nu un număr.
6. Dacă `last` (ultima înscriere) există, se ia codul grupei ei; dacă nu (`undefined`, studentul nu are înscrieri), `?.` dă `undefined` fără eroare, iar `??` îl înlocuiește cu textul „neînscris”.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-03 etapa-04 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 13 files changed, 337 insertions(+), 10 deletions(-)
```

Pe scurt:

- `api/`: ruta `GET /api/studenti/:id` (controler, `findOne` în serviciu), `src/students/average.ts`;
- `web/`: ruta `studenti/:id`, pagina `StudentPage`, componentele `StudentInfo` și `EnrollmentCard`, `src/format.ts`, legăturile din listă, stilurile fișei;
- `shared/`: tipurile `Student`, `StudentDetail`, `Enrollment` ... în `src/students.ts` (`StudentRow` devine `Omit<Student, 'data_nasterii'>`);
