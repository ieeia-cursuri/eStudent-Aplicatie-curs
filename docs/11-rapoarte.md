# 11. Rapoarte și grafice

## Obiectivul etapei

Apare pagina **Rapoarte**, pentru secretariat și profesori. Pentru un an universitar ales, ea arată distribuția notelor (câte note de 1, de 2, ..., de 10), media și partea notelor de trecere, apoi rezultatele fiecărei grupe: studenți, promovați, promovabilitate, media notelor. Totul apare și în **grafice**. Pe server învățăm **agregările** cu Prisma (`groupBy`) și **SQL scris de mână** (`$queryRaw`), într-un mod sigur față de atacurile prin injecție SQL. În interfață învățăm biblioteca de grafice **Recharts** și hook-ul **`useMemo`**.

## Ce trebuie să știi dinainte

- [Capitolul 4](04-fisa-studentului.md): media ponderată, `reduce`.
- [Capitolul 7](07-catalog.md): funcțiile pure, listele de selecție păstrate în adresă.
- [Capitolul 10](10-roluri.md): `@Roles(...)`, meniul după rol.
- Din cursul de baze de date: `GROUP BY`, funcțiile de agregare (`count`, `sum`, `avg`, `min`), `LEFT JOIN`, subinterogările cu `WITH`.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - adaugi ruta `GET /api/rapoarte/distributia-notelor?an=`, scrisă cu `groupBy`;
> - adaugi ruta `GET /api/rapoarte/grupe?an=`, scrisă în SQL, cu `$queryRaw`;
> - verifici că parametrii interogării SQL nu pot schimba comanda (injecția SQL);
> - desenezi graficele cu Recharts și calculezi rezumatul cu `useMemo`;
> - deschizi pagina Rapoarte secretariatului și profesorilor.

## 11.1 Agregări cu Prisma: `groupBy`

### Teorie

Un raport nu întoarce linii din tabele, ci **valori calculate** din grupuri de linii: câte note de 8 s-au dat, media unei grupe. În SQL, asta înseamnă `GROUP BY` și funcții de agregare. Calculul se face **în baza de date**: serverul primește 10 numere, nu toate notele, ca să le numere el.

Prisma are metoda `groupBy`:

```ts
prisma.note.groupBy({ by: ['nota'], where: {...}, _count: { _all: true } })
```

Ea generează aproximativ `SELECT nota, count(*) FROM note WHERE ... GROUP BY nota`. Filtrul `where` poate folosi și relațiile: aici, „notele înscrierilor din anul ales”.

O notă care nu s-a dat deloc (de exemplu 1) **nu apare** în rezultatul unui `GROUP BY`: nu există niciun grup pentru ea. Graficul are însă nevoie de toate cele 10 note, deci completăm lipsurile cu 0.

### În proiect

Modulul nou `api/src/reports/`. Scara notelor și completarea distribuției (`api/src/reports/grade-scale.ts`):

```ts
// O pereche (tuplu) [nota, numarul de note]: doua elemente, fiecare cu tipul si sensul lui
export type GradeCount = [nota: number, numar: number];

// Completeaza distributia cu notele care lipsesc (numar 0), in ordine, de la 1 la 10.
export function fullDistribution(counts: GradeCount[]): GradeBucket[] {
  const byGrade = new Map(counts); // un Map se poate construi direct dintr-o lista de perechi
  const result: GradeBucket[] = [];
  for (let nota = MIN_GRADE; nota <= MAX_GRADE; nota++) {
    result.push({ nota, numar: byGrade.get(nota) ?? 0 });
  }
  return result;
}
```

Serviciul (`api/src/reports/reports.service.ts`):

```ts
// Cate note de fiecare valoare (1..10) s-au dat in anul universitar ales.
// groupBy: Prisma genereaza SELECT nota, count(*) ... GROUP BY nota
async gradeDistribution(yearId: number): Promise<GradeBucket[]> {
  await this.checkYear(yearId);
  const groups = await this.prisma.note.groupBy({
    by: ['nota'],
    where: { studenti_grupe: { pk_an_universitar: yearId } },
    _count: { _all: true },
  });
  const counts = groups.map((g): GradeCount => [g.nota, g._count._all]);
  return fullDistribution(counts);
}
```

Controlerul are `@Roles('secretariat', 'profesor')` pe clasă și două metode `GET`, cu parametrul `an` verificat de `ParseIntPipe`.

> [!NOTE]
> **Observație: tupluri**
> Un **tuplu** este o listă cu un număr fix de elemente, fiecare cu tipul lui: `[number, number]`. Etichetele din `[nota: number, numar: number]` nu schimbă nimic la rulare (tot o listă de două numere este), dar spun cititorului ce înseamnă fiecare poziție. Un `Map` se construiește direct dintr-o listă de tupluri `[cheie, valoare]`. Fără tipul `GradeCount`, TypeScript ar deduce pentru `[g.nota, g._count._all]` tipul `number[]`, o listă de lungime oarecare, pe care `new Map(...)` nu o acceptă.

### Rezultat

```text
LOG [RoutesResolver] ReportsController {/api/rapoarte}: +0ms
LOG [RouterExplorer] Mapped {/api/rapoarte/distributia-notelor, GET} route +1ms
LOG [RouterExplorer] Mapped {/api/rapoarte/grupe, GET} route +0ms
```

```text
PS> curl.exe "http://localhost:3000/api/rapoarte/distributia-notelor?an=2" -H "Authorization: Bearer $tokenProfesor"
[{"nota":1,"numar":0},{"nota":2,"numar":0},{"nota":3,"numar":0},{"nota":4,"numar":2},{"nota":5,"numar":3},{"nota":6,"numar":5},{"nota":7,"numar":5},{"nota":8,"numar":6},{"nota":9,"numar":6},{"nota":10,"numar":5}]
```

## 11.2 SQL scris de mână: `$queryRaw` și injecția SQL

### Teorie

Raportul pe grupe are **două niveluri** de grupare:

1. pentru fiecare student: câte note are, suma lor și nota cea mai mică (un student promovează dacă are note și niciuna nu este sub 5);
2. pentru fiecare grupă: câți studenți, câți promovați, media tuturor notelor.

Metodele Prisma nu pot exprima ușor o astfel de interogare. Pentru asemenea cazuri, Prisma permite **SQL scris de mână**, cu `$queryRaw`.

Pericolul SQL-ului scris de mână este **injecția SQL**: o valoare primită de la utilizator, lipită în textul comenzii, poate schimba comanda. Dacă am construi textul așa:

```ts
// GRESIT: valoarea devine parte din comanda SQL
const sql = `SELECT ... WHERE pk_an_universitar = ${an}`;
```

atunci, pentru `an = "2; DROP TABLE note"`, baza de date ar primi **două** comenzi.

`$queryRaw` se folosește însă ca **template literal etichetat** (*tagged template*): `` prisma.$queryRaw`SELECT ... ${an}` ``, fără paranteze. Prisma primește separat bucățile de text și valorile, iar valorile devin **parametri** ai comenzii:

```text
SELECT ... WHERE sg.pk_an_universitar = $1 ... p.minima >= $2        parametri: [2, 5]
```

Baza de date tratează un parametru doar ca valoare, niciodată ca text SQL. Oricare ar fi valoarea, comanda rămâne cea scrisă de noi.

> [!WARNING]
> Prisma are și `$queryRawUnsafe(text)`, care primește un text obișnuit. Cu el, protecția dispare: textul se trimite așa cum este. Nu îl folosiți niciodată cu valori venite de la utilizator.

### În proiect

`api/src/reports/reports.service.ts`:

```ts
// Media si promovabilitatea fiecarei grupe intr-un an universitar.
// Interogarea are doua niveluri de grupare (pe student, apoi pe grupa), greu de scris cu
// metodele Prisma, deci o scriem in SQL. $queryRaw cu `...` (template literal etichetat):
// ${yearId} si ${PASS_GRADE} devin PARAMETRI ($1, $2), nu text lipit in comanda SQL.
async groupResults(yearId: number): Promise<GroupReport[]> {
  await this.checkYear(yearId);
  return this.prisma.$queryRaw<GroupReport[]>`
    WITH pe_student AS (
      SELECT sg.pk_grupa, sg.pk_student,
             count(n.pk_nota) AS note, coalesce(sum(n.nota), 0) AS suma, min(n.nota) AS minima
      FROM studenti_grupe sg
      LEFT JOIN note n ON n.pk_student_grupa = sg.pk_student_grupa
      WHERE sg.pk_an_universitar = ${yearId}
      GROUP BY sg.pk_grupa, sg.pk_student
    )
    SELECT g.pk_grupa, g.cod_grupa,
           count(*)::int AS studenti,
           count(*) FILTER (WHERE p.note > 0 AND p.minima >= ${PASS_GRADE})::int AS promovati,
           round(sum(p.suma)::numeric / nullif(sum(p.note), 0), 2)::float8 AS media
    FROM pe_student p
    JOIN grupe g ON g.pk_grupa = p.pk_grupa
    GROUP BY g.pk_grupa, g.cod_grupa
    ORDER BY g.cod_grupa`;
}
```

Câteva detalii:

- `LEFT JOIN`: un student fără note rămâne în raport (are `note = 0`, deci nu este promovat);
- `count(*) FILTER (WHERE ...)` numără doar liniile care îndeplinesc condiția;
- `nullif(sum(p.note), 0)` evită împărțirea la zero: o grupă fără note are media `NULL`;
- conversiile `::int` și `::float8`: PostgreSQL întoarce `count` ca `bigint` și `round(...)` ca `numeric`. Driverul le-ar transmite ca `BigInt` și ca text sau `Decimal`, pe care `JSON.stringify` nu le transformă în numere simple. Le convertim în SQL în tipuri care devin numere JavaScript;
- `$queryRaw<GroupReport[]>`: tipul rezultatului îl spunem noi. Prisma nu poate verifica un SQL scris de mână, deci forma exactă a răspunsului o verificăm noi, rulând ruta (rezultatul de mai jos).

Tipurile răspunsurilor, `GradeBucket` (o linie din distribuție: `nota`, `numar`) și `GroupReport`, sunt în `shared/src/reports.ts`, folosite și de server, și de pagina rapoartelor. Aici, tipul comun protejează doar o parte: interfața și serverul nu pot folosi nume diferite de câmpuri, dar nimic nu verifică la compilare că SQL-ul chiar întoarce acele coloane. De aceea, după orice schimbare a interogării, verificați răspunsul rutei; în capitolul 14 vedem cum face asta un test automat.

### Rezultat

```text
PS> curl.exe "http://localhost:3000/api/rapoarte/grupe?an=2" -H "Authorization: Bearer $tokenProfesor"
[{"pk_grupa":2,"cod_grupa":"6302","studenti":2,"promovati":2,"media":7.5},{"pk_grupa":3,"cod_grupa":"6401","studenti":3,"promovati":3,"media":7.5},{"pk_grupa":4,"cod_grupa":"6402","studenti":3,"promovati":2,"media":6.2},{"pk_grupa":5,"cod_grupa":"6403","studenti":6,"promovati":6,"media":7.88}]
```

În grupa 6402, un student are nota 4: 2 promovați din 3. Încercarea de injecție este oprită încă de `ParseIntPipe`, înainte să ajungă la SQL. Chiar fără el, valoarea ar fi ajuns în comandă ca parametru, nu ca text:

```text
PS> curl.exe "http://localhost:3000/api/rapoarte/grupe?an=2;%20DROP%20TABLE%20note" -H "Authorization: Bearer $tokenProfesor"
{"message":"Validation failed (numeric string is expected)","error":"Bad Request","statusCode":400}
```

## 11.3 Grafice cu Recharts

### Teorie

**Recharts** este o bibliotecă de grafice pentru React: un grafic se scrie ca o compunere de componente, ca orice altă parte a interfeței. Desenul este un SVG, deci rămâne clar la orice mărire.

```tsx
<BarChart width={560} height={260} data={date}>   {/* graficul și datele lui */}
  <CartesianGrid strokeDasharray="3 3" />           {/* liniile de fundal */}
  <XAxis dataKey="nota" />                          {/* axa X: câmpul "nota" al fiecărui element */}
  <YAxis allowDecimals={false} />                   {/* axa Y: doar numere întregi */}
  <Tooltip />                                       {/* eticheta de la trecerea mouse-ului */}
  <Bar dataKey="numar" name="Note" fill="#2f5597" /> {/* barele: câmpul "numar" */}
</BarChart>
```

Datele sunt o listă de obiecte; fiecare componentă alege câmpul ei cu `dataKey`. Mai multe `<Bar>` cu același `stackId` se așază una peste alta (barele suprapuse).

Pachetul nou se instalează pentru `web`, din rădăcină:

```powershell
npm install recharts -w web
```

### În proiect

`web/src/pages/ReportsPage.tsx` (ruta `/rapoarte`, pentru secretariat și profesori; legătura „Rapoarte” în meniu și cardul de pe pagina de start). Anul ales stă în adresă (`/rapoarte?an=2`), ca la Catalog. Rapoartele se cer doar după alegerea anului (`enabled: year !== null`).

```tsx
// Culorile graficelor. "satisfies" verifica forma obiectului (toate valorile sunt texte),
// dar pastreaza cheile exacte: CHART_COLORS.promovati exista, CHART_COLORS.promvati este o eroare.
const CHART_COLORS = {
  note: '#2f5597',
  promovati: '#2e7d32',
  nepromovati: '#c62828',
} satisfies Record<string, string>
...
<BarChart width={560} height={260} data={groupBars}>
  <CartesianGrid strokeDasharray="3 3" vertical={false} />
  <XAxis dataKey="cod_grupa" />
  <YAxis allowDecimals={false} />
  <Tooltip />
  <Legend />
  {/* stackId: barele cu acelasi id se aseaza una peste alta */}
  <Bar dataKey="promovati" name="Promovați" stackId="s" fill={CHART_COLORS.promovati} />
  <Bar dataKey="nepromovati" name="Nepromovați" stackId="s" fill={CHART_COLORS.nepromovati} />
</BarChart>
```

Graficele au dimensiuni fixe. `ResponsiveContainer`, componenta Recharts care potrivește graficul la lățimea paginii, măsoară elementul părinte cu `ResizeObserver` și are nevoie ca părintele să aibă o înălțime. Cu dimensiuni fixe, graficul nu depinde de lățimea ferestrei, iar codul rămâne mai simplu.

> [!NOTE]
> **Observație: `satisfies`**
> Cu o adnotare, `const CHART_COLORS: Record<string, string> = {...}`, TypeScript uită cheile: `CHART_COLORS.promvati` (greșit scris) este acceptat și dă `undefined` la rulare. Fără adnotare, cheile se păstrează, dar nimic nu verifică dacă valorile sunt texte. `satisfies Record<string, string>` face ambele lucruri: verifică forma obiectului și păstrează tipul exact dedus din el.

### Rezultat

![Pagina Rapoarte pentru 2025-2026](img/11-rapoarte.png)

La trecerea mouse-ului peste o bară, `Tooltip` arată valoarea ei:

![Eticheta barei notei 8](img/11-tooltip.png)

## 11.4 Valori calculate: `useMemo`

### Teorie

Rezumatul de deasupra graficului (32 de note, media 7,50, 94 % note de trecere) se **calculează** din distribuție. Nu este o stare separată: dacă l-am ține în `useState`, ar trebui actualizat de mână la fiecare schimbare a datelor și ar putea rămâne nesincronizat. O valoare care se poate calcula din altele se calculează în timpul desenării.

Componenta se redesenează însă și din alte motive (o schimbare din meniu, din cache). **`useMemo(calcul, [dependențe])`** păstrează rezultatul și îl calculează din nou doar când se schimbă una dintre dependențe. Avantajele:

- nu se repetă un calcul costisitor (aici, calculul este mic; contează pe liste mari);
- rezultatul rămâne **același obiect** cât timp datele nu se schimbă. O listă construită cu `map` la fiecare desenare ar fi mereu alt obiect, iar componentele care o primesc (graficul) ar crede că datele s-au schimbat.

### În proiect

Calculul este o funcție pură, separată de componentă (`web/src/report-summary.ts`):

```ts
// Rezumatul unei distributii a notelor: totalul, media si partea notelor de trecere
export function summarize(buckets: GradeBucket[]): DistributionSummary {
  const total = buckets.reduce((s, b) => s + b.numar, 0)
  if (total === 0) return { total, average: null, passRate: null }
  const sum = buckets.reduce((s, b) => s + b.nota * b.numar, 0)
  const passed = buckets.filter((b) => b.nota >= 5).reduce((s, b) => s + b.numar, 0)
  return { total, average: sum / total, passRate: passed / total }
}
```

În pagină:

```tsx
// useMemo: rezultatul se calculeaza din nou doar cand se schimba datele (nu la fiecare desenare)
const summary = useMemo(() => summarize(distribution.data ?? []), [distribution.data])
// datele graficului grupelor: cati au promovat si cati nu, pentru barele suprapuse
const groupBars = useMemo(
  () => (groups.data ?? []).map((g) => ({ cod_grupa: g.cod_grupa, promovati: g.promovati, nepromovati: g.studenti - g.promovati })),
  [groups.data],
)
```

> [!TIP]
> `useMemo` nu este obligatoriu pentru corectitudine: fără el, pagina ar arăta la fel. Folosiți-l pentru calcule costisitoare sau pentru obiecte transmise altor componente, nu pentru orice expresie.

### Rezultat

Rezumatul pentru 2025-2026 este cel din captura din 11.3: 32 de note, media 7,50, 94 % note de trecere. Se verifică din distribuția din 11.1: suma notelor este 240, iar 240 / 32 = 7,50; 30 de note de trecere din 32 = 94 %. La alegerea altui an, rezumatul și graficele se calculează din nou, din datele noi.

## Rulează și verifică

Din folderul proiectului (`npm install` aduce pachetul nou `recharts`):

```powershell
docker compose up -d db
npm install
npm run start:dev -w api
```

În altă fereastră, tot din folderul proiectului:

```powershell
npm run dev -w web
```

1. La pornire, jurnalul serverului arată cele două rute noi (rezultatul din 11.1).
2. Autentificați-vă ca `profesor` și deschideți „Rapoarte” (http://localhost:5173/rapoarte). Alegeți 2025-2026: pagina arată ca în captura din 11.3, cu rezumatul din 11.4. Treceți cu mouse-ul peste bare.
3. Comparați anii 2024-2025 și 2025-2026: adresa se schimbă (`/rapoarte?an=...`), iar rezumatul, tabelul și graficele urmează anul ales.
4. Cu `curl.exe` și tokenul profesorului, cereți cele două rapoarte pentru `an=2` și comparați cu rezultatele din 11.1 și 11.2; încercarea de injecție din 11.2 răspunde `400`.
5. În `psql`, rulați interogarea din `groupResults` cu `2` și `5` în locul parametrilor și comparați rezultatul cu tabelul din pagină.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| `Do not know how to serialize a BigInt` | rezultatul lui `count(*)` din `$queryRaw` nu a fost convertit (`::int`) |
| media apare ca text (`"7.50"`) sau ca obiect | `round(...)` întoarce `numeric`; lipsește `::float8` |
| graficul nu are barele notelor 1, 2, 3 | distribuția nu a fost completată cu zerouri (`GROUP BY` nu produce grupuri goale) |
| `$queryRaw(...)` cu paranteze dă eroare sau trimite textul fără parametri | `$queryRaw` se folosește ca template etichetat: `` $queryRaw`...` `` |
| o grupă fără note apare cu media `0` | lipsește `nullif(..., 0)`; media unei grupe fără note nu există (`null`) |
| graficul nu apare în pagină | `ResponsiveContainer` într-un părinte fără înălțime; aici folosim dimensiuni fixe |
| rezumatul rămâne cel vechi după schimbarea anului | lista de dependențe a lui `useMemo` nu conține datele (`[distribution.data]`) |

## Lucrează singur

Pornind de la `etapa-11`:

1. Adăugați în raportul grupelor coloana „Studenți fără note”. Calculați-o în SQL (`count(*) FILTER (WHERE p.note = 0)`), apoi afișați-o în tabel.
2. Pregătiți capitolul 12: creați tabela `confirmari_email` (studentul, amprenta tokenului, expirarea, momentul folosirii) și ruta publică `POST /api/confirmare-email` { "token": "..." }, care confirmă adresa de email a studentului (coloana nouă `studenti.email_confirmat_la`). Un token se folosește o singură dată și expiră după 24 de ore. Verificați pornind aplicația (un token valid confirmă adresa o singură dată, a doua oară este refuzat, iar un token necunoscut primește `400`) și comparați cu soluția: `git diff etapa-11 etapa-12 -- api/src web/src shared`.
3. **Temă pentru capitolul 12 (faceți-o din timp):** creați-vă un cont gratuit la serviciul de email Brevo (https://www.brevo.com) și adăugați ca expeditor (*Senders*) adresa voastră de email; Brevo cere verificarea ei (urmați pașii din cont). Un cont nou poate fi verificat de Brevo înainte să primească voie să trimită mailuri, iar verificarea poate dura. Nu creați încă nicio cheie API: o creăm împreună în capitolul 12.

## Întrebări de verificare

1. De ce se calculează agregările în baza de date și nu în serverul Node?
2. De ce lipsesc unele note din rezultatul lui `groupBy` și cum le adăugăm?
3. Ce este injecția SQL? Cum o previne `` $queryRaw`...` ``?
4. De ce avem nevoie de `::int` și `::float8` în interogarea scrisă de mână?
5. Cum se construiesc barele suprapuse în Recharts?
6. Ce face `useMemo` și când merită folosit?
7. Ce diferență este între `: Record<string, string>` și `satisfies Record<string, string>`?

<details>
<summary>Răspunsuri</summary>

1. Baza de date este făcută pentru asta și trimite doar rezultatul (câteva numere), nu toate liniile. Serverul ar trebui altfel să primească și să parcurgă toate notele, ceea ce e mai lent și consumă mai multă memorie și rețea.
2. `GROUP BY` produce grupuri doar pentru valorile care apar în date; o notă nedată nu are niciun grup. `fullDistribution` parcurge notele de la 1 la 10 și pune 0 unde nu există grup.
3. O valoare primită de la utilizator, lipită în textul unei comenzi SQL, care schimbă comanda (de exemplu, adaugă `DROP TABLE`). Template-ul etichetat trimite separat textul și valorile: valorile devin parametri (`$1`, `$2`), pe care baza de date îi tratează doar ca date.
4. PostgreSQL întoarce `count` ca `bigint` și `round` ca `numeric`, iar driverul le transmite ca `BigInt` și ca text sau `Decimal`. JSON-ul nu le reprezintă ca numere simple. `::int` și `::float8` le transformă în tipuri care devin numere JavaScript obișnuite.
5. Cu mai multe componente `<Bar>` care au același `stackId`; fiecare desenează câmpul ei (`dataKey`), una peste alta.
6. Păstrează rezultatul unui calcul între desenări și îl refac doar când se schimbă dependențele. Merită pentru calcule costisitoare și pentru obiecte sau liste transmise altor componente, care trebuie să rămână același obiect cât timp datele nu se schimbă.
7. Adnotarea dă variabilei tipul `Record<string, string>`: orice cheie este acceptată, deci o greșeală de scriere nu este semnalată. `satisfies` doar verifică că obiectul are această formă, iar variabila își păstrează tipul exact, cu cheile cunoscute.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-10 etapa-11 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 17 files changed, 530 insertions(+), 23 deletions(-)
```

Pe scurt:

- `shared/`: tipurile `GradeBucket` și `GroupReport` (`shared/src/reports.ts`);
- `api/`: modulul `src/reports/` (controler, serviciu cu `groupBy` și `$queryRaw`, `grade-scale.ts`);
- `web/`:
  - pachetul `recharts`, pagina `ReportsPage`, `report-summary.ts`;
  - legătura „Rapoarte” în meniu și cardul de pe pagina de start (nu mai este „în curând”), stilurile rapoartelor;
