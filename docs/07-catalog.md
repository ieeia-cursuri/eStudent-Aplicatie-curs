# 7. Catalogul: introducerea notelor

## Obiectivul etapei

Apare pagina **Catalog**: profesorul alege anul universitar, grupa și disciplina, iar aplicația afișează studenții grupei, fiecare cu un câmp pentru notă. Profesorul scrie notele și le salvează deodată. Pe server învățăm unde stă **logica de business** (regulile aplicației: „disciplina trebuie să fie a grupei”, „notele se dau doar studenților înscriși”) și cum se testează cu **teste unitare cu mock-uri**, fără bază de date. În interfață învățăm **listele de selecție dependente**, **tabelul editabil** și **testarea componentelor** izolate cu Testing Library.

## Ce trebuie să știi dinainte

- [Capitolul 4](04-fisa-studentului.md): `include` în Prisma, funcțiile pure și testul lor unitar (`average.spec.ts`).
- [Capitolul 5](05-formulare.md): DTO-uri, `ValidationPipe`, formulare controlate.
- [Capitolul 6](06-stergere-erori-documentatie.md): `useQuery`, `useMutation`, invalidarea cache-ului, `ApiError`.
- Din etapa 0: tabelele `studenti_grupe` (înscrierea unui student într-o grupă, într-un an universitar) și `note` (cel mult o notă pe disciplină pentru o înscriere: `uk_note_stud_disc`).

> [!IMPORTANT]
> **Obiectivele lucrării**
> - adaugi rutele `GET /api/ani-universitari`, `GET /api/discipline?grupa=`, `GET /api/catalog?grupa=&disciplina=&an=` și `PUT /api/catalog`;
> - scrii regulile catalogului în `CatalogService` și calculul modificărilor într-o funcție pură;
> - testezi serviciul cu un `PrismaService` simulat (mock);
> - construiești pagina Catalog: trei liste de selecție dependente și un tabel de note editabil;
> - testezi o componentă izolată (`GradesTable`), fără server și fără router.

## 7.1 Logica de business în servicii

### Teorie

Până acum, serviciile doar citeau și scriau date. Catalogul are **reguli**:

1. o disciplină se poate nota doar într-o grupă care o studiază: aceeași specializare și același an de studiu;
2. notele se dau doar studenților **înscriși** în grupă în anul universitar ales;
3. o notă este un întreg între 1 și 10; un câmp gol înseamnă „fără notă” (o notă existentă se șterge);
4. se scrie în baza de date doar ce s-a schimbat.

Regula 3 privește **forma** datelor și o verifică DTO-ul (capitolul 5). Regulile 1, 2 și 4 privesc **sensul** datelor: au nevoie de baza de date și de decizii. Locul lor este **serviciul**: controlerul rămâne subțire (primește cererea, apelează serviciul), iar regulile pot fi testate fără HTTP.

Regula 4 este un calcul fără bază de date: din notele actuale și notele trimise rezultă ce trebuie adăugat, modificat și șters. O scriem ca **funcție pură**, ca media ponderată din capitolul 4.

### În proiect

Modulul nou `api/src/catalog/`. Funcția pură (`api/src/catalog/grade-changes.ts`):

```ts
// current: pentru fiecare inscriere (pk_student_grupa), nota actuala sau null
export function planGradeChanges(current: Map<number, number | null>, submitted: GradeEntry[]): GradeChanges {
  const changes: GradeChanges = { create: [], update: [], remove: [] };
  for (const { pk_student_grupa, nota } of submitted) {
    const old = current.get(pk_student_grupa) ?? null;
    if (old === nota) continue; // nimic nou
    if (nota === null) changes.remove.push(pk_student_grupa);
    else if (old === null) changes.create.push({ pk_student_grupa, nota });
    else changes.update.push({ pk_student_grupa, nota });
  }
  return changes;
}
```

Serviciul (`api/src/catalog/catalog.service.ts`) verifică regulile, apoi aplică modificările:

```ts
// Salveaza notele trimise: adauga, modifica sau sterge, doar unde s-a schimbat ceva.
async saveGrades(dto: SaveGradesDto): Promise<{ adaugate: number; modificate: number; sterse: number }> {
  await this.checkDiscipline(dto.grupa, dto.disciplina);

  // notele actuale ale studentilor inscrisi in grupa in acel an, la disciplina aleasa
  const enrolments = await this.prisma.studenti_grupe.findMany({
    where: { pk_grupa: dto.grupa, pk_an_universitar: dto.an },
    select: { pk_student_grupa: true, note: { where: { pk_disciplina: dto.disciplina }, select: { nota: true } } },
  });
  const current = new Map<number, number | null>(enrolments.map((e) => [e.pk_student_grupa, e.note[0]?.nota ?? null]));

  // regula: se pot da note doar studentilor inscrisi in grupa, in anul ales
  const strangers = dto.note.filter((n) => !current.has(n.pk_student_grupa));
  if (strangers.length > 0) {
    throw new BadRequestException('Unii studenți nu sunt înscriși în această grupă în anul universitar ales');
  }

  const changes = planGradeChanges(current, dto.note);
  const data_examen = new Date(dto.data_examen);
  for (const c of changes.create) {
    await this.prisma.note.create({
      data: { pk_student_grupa: c.pk_student_grupa, pk_disciplina: dto.disciplina, nota: c.nota, data_examen },
    });
  }
  for (const c of changes.update) {
    await this.prisma.note.updateMany({
      where: { pk_student_grupa: c.pk_student_grupa, pk_disciplina: dto.disciplina },
      data: { nota: c.nota, data_examen },
    });
  }
  if (changes.remove.length > 0) {
    await this.prisma.note.deleteMany({
      where: { pk_student_grupa: { in: changes.remove }, pk_disciplina: dto.disciplina },
    });
  }
  return { adaugate: changes.create.length, modificate: changes.update.length, sterse: changes.remove.length };
}
```

și regula 1:

```ts
// regula: disciplina trebuie sa fie a specializarii si anului de studiu ale grupei
private async checkDiscipline(groupId: number, disciplineId: number) {
  const group = await this.findGroup(groupId);
  const discipline = await this.prisma.discipline.findUnique({ where: { pk_disciplina: disciplineId } });
  if (!discipline) throw new NotFoundException(`Disciplina ${disciplineId} nu exista`);
  if (discipline.pk_specializare !== group.pk_specializare || discipline.pk_an_studiu !== group.pk_an_studiu) {
    throw new BadRequestException(`Disciplina ${discipline.cod_disciplina} nu se studiază în grupa ${group.cod_grupa}`);
  }
  return { group, discipline };
}
```

Celelalte metode: `findDisciplines(groupId)` (disciplinele cu specializarea și anul de studiu ale grupei) și `findCatalog(groupId, disciplineId, yearId)`: înscrierile grupei în anul ales, cu studentul și nota la disciplină, ordonate după nume.

> [!WARNING]
> Salvarea face mai multe scrieri, una după alta. Regulile sunt verificate **înainte** de prima scriere, deci o cerere greșită nu schimbă nimic. Dacă baza de date ar cădea însă la jumătatea scrierilor, o parte din note ar fi salvate, iar restul nu. Capitolul 8 arată cum se grupează mai multe scrieri într-o **tranzacție**: toate sau niciuna.

Datele primite se verifică întâi cu DTO-ul (`api/src/catalog/dto/save-grades.dto.ts`). Notele sunt o **listă de obiecte**, iar fiecare obiect are regulile lui:

```ts
// O linie din catalog: inscrierea studentului si nota (null = fara nota)
export class GradeEntryDto {
  @IsInt()
  pk_student_grupa!: number;

  @IsOptional() // null: nota se sterge (sau nu se adauga)
  @Max(10, { message: 'Nota este între 1 și 10' })
  @Min(1, { message: 'Nota este între 1 și 10' })
  @IsInt({ message: 'Nota este un număr întreg' })
  nota!: number | null;
}

export class SaveGradesDto {
  ...
  // fiecare element al listei se verifica dupa regulile din GradeEntryDto;
  // @Type spune ce clasa sa construiasca pentru elemente (JSON-ul nu are tipuri)
  @ValidateNested({ each: true })
  @Type(() => GradeEntryDto)
  @IsArray()
  note!: GradeEntryDto[];
}
```

Controlerul (`api/src/catalog/catalog.controller.ts`) are patru metode scurte. Salvarea folosește **`PUT`**: trimitem starea dorită a catalogului, iar aceeași cerere, repetată, dă același rezultat (a doua oară nu se mai schimbă nimic). Ruta `GET /api/ani-universitari` stă în modulul structurii facultății (`FacultyController`), lângă domenii și grupe; a fost primul exercițiu din capitolul 2.

> [!NOTE]
> **Observație: `Map`**
> `Map<K, V>` este o colecție de perechi cheie → valoare, cu metodele `get(cheie)`, `set(cheie, valoare)`, `has(cheie)`, `delete(cheie)` și proprietatea `size`. Aici cheia este `pk_student_grupa`, iar valoarea, nota actuală. Spre deosebire de un obiect obișnuit (`Record`), cheile pot fi numere (sau orice alt tip) și rămân numere; `has` răspunde rapid, fără să parcurgă o listă. `new Map(lista_de_perechi)` construiește colecția dintr-o listă de perechi `[cheie, valoare]`.

> [!NOTE]
> **Observație: funcțiile pure**
> O funcție **pură** întoarce mereu același rezultat pentru aceleași argumente și nu schimbă nimic în afara ei (nu scrie în baza de date, nu modifică argumentele). `planGradeChanges` construiește un obiect nou și nu modifică `current`. Funcțiile pure se înțeleg ușor și se testează cel mai ușor: date de intrare → rezultatul așteptat.

### Rezultat

```text
LOG [RouterExplorer] Mapped {/api/ani-universitari, GET} route +1ms
LOG [RouterExplorer] Mapped {/api/discipline, GET} route +0ms
LOG [RouterExplorer] Mapped {/api/catalog, GET} route +0ms
LOG [RouterExplorer] Mapped {/api/catalog, PUT} route +0ms
```

```text
PS> curl.exe "http://localhost:3000/api/catalog?grupa=5&disciplina=7&an=3"
{"grupa":"6403","disciplina":"Sisteme de achiziție a datelor I","an_universitar":"2026-2027","randuri":[{"pk_student_grupa":34,"pk_student":7,"nume_student":"Hogaș","prenume_student":"Ionel","nota":null,"data_examen":null},{"pk_student_grupa":33,"pk_student":15,"nume_student":"Moisă","prenume_student":"Cristina","nota":null,"data_examen":null}]}
```

O notă 11 este oprită de DTO. Mesajele regulilor din elementele unei liste încep cu poziția elementului (`note.0.` = primul element):

```text
{"message":["note.0.Nota este între 1 și 10"],"error":"Bad Request","statusCode":400}
```

## 7.2 Teste unitare cu mock-uri

### Teorie

Testele e2e (capitolele 2–6) pornesc toată aplicația și folosesc baza de test: sunt sigure, dar lente și au nevoie de Docker. Pentru **regulile** unui serviciu putem scrie teste mai mici: serviciul primește, în locul lui `PrismaService`, un **mock** („imitație”): un obiect cu aceleași metode, care întorc ce îi spunem noi și țin minte cum au fost apelate.

Injectarea dependențelor (capitolul 2) face asta ușor: `Test.createTestingModule` construiește un modul de test în care `PrismaService` este înlocuit cu mock-ul, iar `CatalogService` îl primește prin constructor, fără să știe diferența.

| | Test unitar cu mock | Test e2e |
|---|---|---|
| ce pornește | doar serviciul | toată aplicația, cu HTTP |
| baza de date | simulată | baza de test, reală |
| ce verifică | regulile și apelurile spre bază | tot drumul cererii |
| viteza | milisecunde | secunde |

### În proiect

`api/src/catalog/catalog.service.spec.ts`:

```ts
// Test unitar cu un mock: in locul lui PrismaService (baza de date reala) dam serviciului
// un obiect cu functii simulate (vi.fn). Testam doar regulile din CatalogService.
describe('CatalogService.saveGrades', () => {
  let service: CatalogService;
  // doar metodele folosite de serviciu; fiecare intoarce ce ii spunem in test
  const prisma = {
    grupe: { findUnique: vi.fn() },
    discipline: { findUnique: vi.fn() },
    studenti_grupe: { findMany: vi.fn() },
    note: { create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    // grupa 6403: specializarea 1, anul de studiu 4
    prisma.grupe.findUnique.mockResolvedValue({ pk_grupa: 5, cod_grupa: '6403', pk_specializare: 1, pk_an_studiu: 4 });
    // modulul de test: serviciul adevarat, cu PrismaService inlocuit de mock
    const moduleRef = await Test.createTestingModule({
      providers: [CatalogService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CatalogService);
  });

  it('refuza o disciplina a altei specializari, fara sa scrie nimic', async () => {
    prisma.discipline.findUnique.mockResolvedValue({ pk_disciplina: 1, cod_disciplina: 'POO', pk_specializare: 2, pk_an_studiu: 3 });
    await expect(service.saveGrades(dto([{ pk_student_grupa: 30, nota: 9 }], 1))).rejects.toThrow(BadRequestException);
    expect(prisma.note.create).not.toHaveBeenCalled();
  });
  ...
```

- `vi.fn()` creează o funcție simulată; `mockResolvedValue(x)` o face să întoarcă o promisiune rezolvată cu `x` (ca o interogare Prisma);
- `{ provide: PrismaService, useValue: prisma }` spune modulului de test: „cine cere `PrismaService` primește obiectul `prisma`”;
- `toHaveBeenCalledWith(...)` verifică argumentele unui apel; `not.toHaveBeenCalled()`, că nu a existat niciun apel.

Ultimul test verifică apelurile exacte pentru o adăugare, o modificare și o ștergere. Funcția pură are testul ei, `grade-changes.spec.ts`, fără mock-uri.

> [!NOTE]
> **Observație: `async` în teste**
> Metodele serviciului sunt `async`, deci testul trebuie să aștepte rezultatul. `await expect(promisiune).rejects.toThrow(...)` așteaptă ca promisiunea să fie respinsă cu eroarea dată. Fără `await`, testul s-ar termina înainte de verificare și ar trece mereu, chiar dacă serviciul ar fi greșit.

### Rezultat

Testele unitare rulează fără Docker și fără server, în câteva secunde:

```text
PS> npm run test:unit
 Test Files  4 passed (4)
      Tests  10 passed (10)
```

Cele 10 teste: 1 pentru `StatusController` (capitolul 1), 3 pentru media ponderată (capitolul 4), 2 pentru `planGradeChanges` și 4 pentru `CatalogService`.

## 7.3 Liste de selecție dependente

### Teorie

Catalogul se alege în trei pași: anul universitar, grupa, disciplina. Lista disciplinelor **depinde** de grupă: are sens doar după ce grupa este aleasă, iar la schimbarea grupei, disciplina aleasă înainte nu mai este valabilă. Lista dependentă se dezactivează până la alegerea grupei și se reîncarcă la fiecare grupă nouă.

Cu TanStack Query, o interogare se poate amâna cu opțiunea **`enabled`**: cât timp este `false`, nu se trimite nicio cerere. Ca la lista studenților (capitolul 3), alegerile stau în adresă: `/catalog?an=3&grupa=5&disciplina=7` se poate salva sau trimite unui coleg.

### În proiect

`web/src/pages/CatalogPage.tsx`:

```tsx
const [params, setParams] = useSearchParams()
const year = Number(params.get('an')) || null
const group = Number(params.get('grupa')) || null
const discipline = Number(params.get('disciplina')) || null
...
// lista dependenta: disciplinele se cer doar dupa ce s-a ales grupa
const disciplines = useQuery({
  queryKey: ['discipline', group],
  queryFn: () => getJson<Discipline[]>(`/api/discipline?grupa=${group}`),
  enabled: group !== null,
})
const catalog = useQuery({
  queryKey: ['catalog', group, discipline, year],
  queryFn: () => getJson<Catalog>(`/api/catalog?grupa=${group}&disciplina=${discipline}&an=${year}`),
  enabled: group !== null && discipline !== null && year !== null,
})

// schimba o alegere; la o grupa noua, disciplina aleasa nu mai este valabila
function choose(name: 'an' | 'grupa' | 'disciplina', value: string) {
  const next = new URLSearchParams(params)
  if (value) next.set(name, value)
  else next.delete(name)
  if (name === 'grupa') next.delete('disciplina')
  setParams(next)
}
```

Lista disciplinelor:

```tsx
<select value={discipline ?? ''} onChange={(e) => choose('disciplina', e.target.value)} disabled={group === null}>
  <option value="">{group === null ? 'Alegeți întâi grupa' : 'Alegeți disciplina'}</option>
  {disciplines.data?.map((d) => (
    <option key={d.pk_disciplina} value={d.pk_disciplina}>
      {d.cod_disciplina} – {d.denumire_disciplina} (sem. {d.semestru})
    </option>
  ))}
</select>
```

`<select>` este și el un câmp controlat (`value` + `onChange`). `disciplines.data?.map(...)`: cât timp lista nu a sosit, `data` este `undefined`, iar `?.` nu afișează nimic.

Meniul primește legătura „Catalog”, iar cardul „Catalog” de pe pagina de start duce la `/catalog`.

### Rezultat

![Catalogul grupei 6403 la SAD1, în 2025-2026](img/07-catalog.png)

## 7.4 Tabelul editabil

### Teorie

Tabelul are câte un câmp pentru nota fiecărui student. Ca să știm ce s-a schimbat, nu ținem în stare tot tabelul, ci doar **modificările**: o colecție `pk_student_grupa → textul scris`. Valoarea afișată într-un câmp este modificarea, dacă există, altfel nota din baza de date. Astfel:

- butonul „Salvează notele (2)” știe câte note s-au schimbat (`edits.size`);
- se trimit serverului doar notele schimbate;
- o notă readusă la valoarea inițială dispare din modificări.

Când profesorul alege alt catalog, modificările nesalvate ale celui vechi nu mai au sens. Cea mai simplă soluție: componenta care le ține primește o **cheie** (`key`) diferită pentru fiecare catalog; când cheia se schimbă, React creează o componentă nouă, cu starea goală.

### În proiect

Trei componente, fiecare cu o singură sarcină:

```text
CatalogPage       alegerile (adresa) și interogările
└── CatalogEditor     modificările, data examenului, salvarea (useMutation)
    └── GradesTable       tabelul: afișează și anunță schimbările (props)
```

`web/src/components/CatalogEditor.tsx`:

```tsx
// doar notele schimbate de profesor: pk_student_grupa -> textul din camp
const [edits, setEdits] = useState<Map<number, string>>(new Map())
const [examDate, setExamDate] = useState(today())

function onChange(pk: number, value: string) {
  const original = catalog.randuri.find((r) => r.pk_student_grupa === pk)?.nota
  const originalText = original == null ? '' : String(original)
  // un Map nou (starea nu se modifica pe loc); nota readusa la valoarea initiala nu mai e o schimbare
  const next = new Map(edits)
  if (value === originalText) next.delete(pk)
  else next.set(pk, value)
  setEdits(next)
  save.reset() // mesajul salvarii anterioare nu mai este actual
}
```

Salvarea transformă colecția în lista cerută de server:

```tsx
note: [...edits].map(([pk_student_grupa, text]) => ({ pk_student_grupa, nota: toGrade(text) })),
```

`[...edits]` transformă colecția `Map` într-o listă de perechi `[cheie, valoare]`.

Notele greșite sunt semnalate imediat, fără să așteptăm serverul (`web/src/grades.ts`):

```ts
// Regulile pentru o nota scrisa in catalog: text gol (fara nota) sau un intreg intre 1 si 10.
// Aceleasi reguli le verifica si serverul; aici le folosim ca utilizatorul sa vada imediat greseala.
export function isValidGrade(text: string): boolean {
  if (text === '') return true
  const n = Number(text)
  return Number.isInteger(n) && n >= 1 && n <= 10
}
```

Verificarea din interfață este doar un ajutor pentru utilizator; **serverul rămâne cel care decide**, pentru că o cerere poate veni și din afara interfeței (de exemplu, din Swagger).

`web/src/components/GradesTable.tsx` primește rândurile, modificările și funcția `onChange`; nu are stare proprie:

```tsx
{rows.map((r, i) => {
  const edited = edits.get(r.pk_student_grupa)
  // valoarea afisata: cea schimbata, daca exista, altfel nota din baza de date
  const value = edited ?? (r.nota === null ? '' : String(r.nota))
  const classes = [edited !== undefined ? 'modificat' : '', isValidGrade(value) ? '' : 'invalid'].join(' ').trim()
  return (
    <tr key={r.pk_student_grupa} className={classes || undefined}>
      <td className="slab">{i + 1}</td>
      <td>
        {r.nume_student} {r.prenume_student}
      </td>
      <td>
        <input
          type="number"
          min={1}
          max={10}
          value={value}
          aria-label={`Nota ${r.nume_student} ${r.prenume_student}`}
          onChange={(e) => onChange(r.pk_student_grupa, e.target.value)}
        />
      </td>
    </tr>
  )
})}
```

`aria-label` dă fiecărui câmp un nume („Nota Hogaș Ionel”), citit de cititoarele de ecran și folosit de teste pentru a găsi câmpul.

Pagina afișează editorul cu o cheie formată din cele trei alegeri:

```tsx
{/* key: alt catalog = alt editor, cu notele schimbate pornind de la zero */}
{catalog.data && group && discipline && year && (
  <CatalogEditor key={`${group}-${discipline}-${year}`} catalog={catalog.data} group={group} discipline={discipline} year={year} />
)}
```

După salvare, editorul golește modificările și invalidează cheile `['catalog']` și `['student']`: catalogul și fișele studenților (mediile lor) se citesc din nou.

### Rezultat

Grupa 6403, în 2026-2027, are doi studenți încă fără note la SAD1. Liniile modificate sunt colorate, nota 11 este marcată, iar salvarea este blocată:

![Note scrise, încă nesalvate; nota 11 este greșită](img/07-catalog-editare.png)

Cu note corecte, „Salvează notele (2)”:

![Notele salvate](img/07-catalog-salvat.png)

Fișa Cristinei Moisă arată acum, în 2026-2027, nota 7 la Sisteme de achiziție a datelor I. (Pentru captura de mai sus, autorul a șters apoi notele din baza de lucru, ca datele să rămână cele din `sql/02_date.sql`.)

## 7.5 Testarea componentelor

### Teorie

Testele interfeței din capitolele anterioare desenau toată aplicația (`renderAt`). O componentă care primește totul prin props, ca `GradesTable`, se poate testa **izolat**: o desenăm cu props alese de noi și verificăm ce afișează și ce funcții apelează. Nu avem nevoie de server, de router sau de cache.

**Testing Library** încurajează căutarea elementelor ca un utilizator: după rol (`getByRole('button', { name: 'Caută' })`), după etichetă (`getByLabelText('Nota Hogaș Ionel')`), după text. Testele nu depind de clasele CSS sau de structura internă a componentei.

### În proiect

`web/test/grades-table.test.tsx`:

```tsx
it('anunta parintele la fiecare schimbare (onChange)', () => {
  const onChange = vi.fn() // o functie simulata, care tine minte cum a fost apelata
  render(<GradesTable rows={rows} edits={new Map()} onChange={onChange} />)
  fireEvent.change(screen.getByLabelText('Nota Hogaș Ionel'), { target: { value: '10' } })
  expect(onChange).toHaveBeenCalledWith(30, '10')
})
```

Alte teste ale componentei: notele existente și câmpurile goale, prioritatea notei schimbate (linia marcată `modificat`), nota greșită marcată `invalid`.

`web/test/catalog-page.test.tsx` testează pagina întreagă: lista disciplinelor este dezactivată până la alegerea grupei și se completează după; cu toate alegerile în adresă, catalogul apare, iar salvarea trimite doar notele schimbate, cu data examenului; o notă greșită blochează salvarea; refuzul serverului este afișat.

### Rezultat

```text
Aplicatia api/:
  [OK]   npm test
         Test Files  4 passed (4)
         Tests  10 passed (10)
         Test Files  7 passed (7)
         Tests  32 passed (32)
Aplicatia web/:
  [OK]   npm test
         Test Files  8 passed (8)
         Tests  37 passed (37)
TOATE TESTELE AU TRECUT.
```

## Testează

```powershell
docker compose up -d db
cd api
npm run start:dev
```

În altă fereastră:

```powershell
cd web
npm run dev
```

Deschideți `http://localhost:5173/catalog`, alegeți 2026-2027, grupa 6403 și disciplina SAD1. Scrieți note, salvați, apoi verificați fișa unuia dintre studenți. Ștergeți o notă (câmp gol) și salvați din nou. Testele unitare ale serverului, fără Docker: `npm run test:unit` în `api/`. Toate testele: `node tests/ruleaza.mjs`.

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| lista disciplinelor rămâne goală după alegerea grupei | cheia interogării nu conține grupa (`['discipline']` în loc de `['discipline', group]`), deci nu se schimbă |
| după schimbarea grupei rămâne aleasă o disciplină a grupei vechi | `choose` nu șterge `disciplina` din adresă când se schimbă grupa |
| modificările nesalvate trec de la un catalog la altul | `CatalogEditor` nu are `key` diferit pentru fiecare catalog |
| `setEdits(edits.set(...))` nu redesenează tabelul | colecția a fost modificată pe loc; React vede același obiect. Se creează un `Map` nou |
| testul unitar trece, deși serviciul este greșit | lipsește `await` în fața lui `expect(...).rejects` |
| `Nest can't resolve dependencies of the CatalogService (?)` în testul unitar | lipsește `{ provide: PrismaService, useValue: ... }` din modulul de test |
| regulile din `GradeEntryDto` nu se aplică elementelor listei | lipsește `@Type(() => GradeEntryDto)`: fără el, `class-transformer` nu știe ce clasă să construiască pentru fiecare element |

## Lucrează singur

Pornind de la `etapa-07`:

1. Afișați sub tabel media notelor din catalog și numărul de studenți promovați (nota cel puțin 5), calculate în interfață din notele afișate.
2. Pregătiți capitolul 8: adăugați ruta `POST /api/inscrieri`, care înscrie o listă de studenți într-o grupă, într-un an universitar. Dacă unul dintre studenți este deja înscris în acel an (`uk_stud_grupe_an`), nu se înscrie niciunul. Verificați cu testele din `etapa-08`.

## Întrebări de verificare

1. Care reguli ale catalogului sunt verificate de DTO și care de serviciu? De ce această împărțire?
2. Ce face `planGradeChanges` și de ce este o funcție separată?
3. Ce este un mock și cum ajunge el în `CatalogService` în testul unitar?
4. De ce lista disciplinelor folosește `enabled: group !== null`?
5. De ce `CatalogEditor` ține doar notele schimbate și nu tot tabelul?
6. Ce avantaj are testarea izolată a lui `GradesTable` față de testarea paginii întregi?

<details>
<summary>Răspunsuri</summary>

1. DTO-ul verifică forma datelor (tipuri, nota între 1 și 10, data examenului). Serviciul verifică regulile care au nevoie de baza de date: disciplina este a grupei, studenții sunt înscriși în grupă în anul ales. Forma se poate verifica fără bază de date, înainte de controler; sensul datelor ține de logica aplicației.
2. Compară notele actuale cu cele trimise și întoarce ce trebuie adăugat, modificat și șters. Fiind o funcție pură, se înțelege și se testează ușor, fără bază de date, iar serviciul rămâne mai scurt.
3. Un obiect care imită o dependență (aici `PrismaService`): are aceleași metode, care întorc valori alese în test și țin minte apelurile. Modulul de test îl înregistrează cu `{ provide: PrismaService, useValue: prisma }`, iar injectarea dependențelor îl dă constructorului serviciului.
4. Fără grupă, cererea `/api/discipline?grupa=null` ar fi greșită (serverul răspunde `400`). `enabled: false` amână cererea până când grupa este aleasă.
5. Ca să știe ce s-a schimbat (butonul arată numărul, se trimit doar notele schimbate) și ca valorile din baza de date să rămână o singură sursă: tabelul afișează modificarea, dacă există, altfel nota primită de la server.
6. Este mai scurt și mai rapid: nu are nevoie de server simulat, router sau cache. Verifică exact contractul componentei: ce afișează pentru niște props date și ce funcții apelează. O greșeală găsită acolo este clar a componentei.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-06 etapa-07 --stat
```

- `api/`: modulul `src/catalog/` (controler, serviciu, `grade-changes.ts`, DTO-ul `SaveGradesDto`), testele unitare `grade-changes.spec.ts` și `catalog.service.spec.ts` (cu mock), ruta `GET /api/ani-universitari`; testul `test/catalog.e2e-spec.ts`;
- `web/`: pagina `CatalogPage`, componentele `CatalogEditor` și `GradesTable`, `grades.ts`, tipurile catalogului și `saveGrades` în `api.ts` (`sendJson` acceptă și `PUT`), legătura „Catalog” în meniu și pe pagina de start, stilurile catalogului; testele `grades-table.test.tsx` și `catalog-page.test.tsx`;
- `tests/structura/07_catalog.test.mjs`, capturile `docs/img/07-*.png`.
