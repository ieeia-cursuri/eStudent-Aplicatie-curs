# 10. Rolurile: secretariat, profesor, student

## Obiectivul etapei

În capitolul 9, orice utilizator autentificat putea face orice. Acum fiecare cont are un **rol**, care decide ce poate face:

- **secretariatul** administrează studenții și înscrierile și vede catalogul;
- **profesorul** vede studenții și dă note;
- **studentul** își vede doar propria situație școlară, în pagina nouă **„Situația mea”**.

Pe server învățăm **autorizarea pe roluri**: decoratorul `@Roles()`, o a doua gardă care îl citește cu `Reflector` și decoratorul de parametru `@CurrentUser()`. În interfață, meniul, paginile și butoanele se adaptează rolului.

## Ce trebuie să știi dinainte

- [Capitolul 9](09-autentificare.md): garda globală `AuthGuard`, metadatele puse cu `SetMetadata` și citite cu `Reflector`, `request.user`, contextul autentificării (`useAuth`), `RequireAuth`.
- [Capitolul 4](04-fisa-studentului.md): fișa studentului (`StudentInfo`, `EnrollmentCard`).
- Tabela `utilizatori` (`baza-si-teste/sql/04_utilizatori.sql`) are deja coloanele `rol` și `pk_student`.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - descrii rolurile o singură dată, ca tip comun `Role` în `shared/`, și verifici cu `satisfies` listele de valori din server și din interfață;
> - scrii decoratorul `@Roles(...)` și garda globală `RolesGuard` (`403 Forbidden`);
> - pui regulile pe controlere și pe metode: scrierea studenților și înscrierile doar pentru secretariat, notele doar pentru profesori;
> - scrii decoratorul `@CurrentUser()` și ruta `GET /api/situatia-mea`;
> - construiești meniul, paginile și butoanele în funcție de rol, plus pagina „Situația mea”.

## 10.1 Autentificare și autorizare

### Teorie

Cele două întrebări sunt diferite:

| | Întrebarea | Cine răspunde | Răspunsul negativ |
|---|---|---|---|
| **autentificarea** | *Cine ești?* | `AuthGuard` (capitolul 9), din token | `401 Unauthorized` |
| **autorizarea** | *Ai voie să faci asta?* | `RolesGuard` (acum), din rolul utilizatorului | `403 Forbidden` |

Un `401` îi spune clientului „autentifică-te (din nou)”; un `403`, „știm cine ești, dar nu ai acest drept; o nouă autentificare nu schimbă nimic”.

Regulile aplicației:

| Rută | secretariat | profesor | student |
|---|:-:|:-:|:-:|
| structura facultății, `GET /api/autentificare/eu` | ✓ | ✓ | ✓ |
| `GET /api/studenti`, `GET /api/studenti/:id` | ✓ | ✓ | |
| `POST`, `PATCH`, `DELETE /api/studenti` | ✓ | | |
| `/api/inscrieri` (toate) | ✓ | | |
| `GET /api/discipline`, `GET /api/catalog` | ✓ | ✓ | |
| `PUT /api/catalog` (notele) | | ✓ | |
| `GET /api/situatia-mea` | | | ✓ |

Regulile se pun ca la `@Public()`: un decorator atașează rutei metadatele (rolurile permise), iar o gardă le citește. Decoratorul se poate pune pe **controler** (regula tuturor rutelor lui) și pe **metodă** (o regulă care o înlocuiește pe cea a controlerului).

### În proiect

Rolurile sunt parte din contract: serverul le trimite (`AuthUser.rol`), interfața le citește. Tipul lor stă deci în `shared/src/auth.ts`, ca **uniune de texte**:

```ts
// Capitolul 10: rolurile, ca uniune de texte (nu enum: shared/ contine doar tipuri).
// Aceleasi valori ca in constrangerea ck_utilizatori_rol din baza de date.
export type Role = 'secretariat' | 'profesor' | 'student';
```

Un tip dispare însă la compilare. Ca să verifice în timpul rulării un text venit din baza de date, serverul are nevoie și de **lista valorilor** (`api/src/auth/role.ts`):

```ts
import type { Role } from '@estudent/shared';

// "as const": elementele au tipurile literale, nu simplul tip string;
// "satisfies readonly Role[]": fiecare element trebuie sa fie un rol din tipul comun.
export const ROLES = ['secretariat', 'profesor', 'student'] as const satisfies readonly Role[];

export type { Role };
```

`satisfies` verifică o valoare față de un tip fără să-i schimbe tipul: `ROLES` rămâne lista celor trei texte literale. Un rol scris greșit oprește compilarea:

```text
src/auth/role.ts(8,50): error TS2322: Type '"admin"' is not assignable to type 'Role'.
```

`AuthUser.rol` (în `shared/`) are acum tipul `Role`, nu `string`. Prisma întoarce însă coloana `rol` ca `string`. `toAuthUser` din `AuthService` o verifică cu `isRole(...)` înainte să o accepte.

Decoratorul (`api/src/auth/roles.decorator.ts`):

```ts
// @Roles('secretariat', 'profesor'): ruta este permisa doar utilizatorilor cu unul dintre roluri.
// Pe controler: pentru toate rutele lui; pe o metoda: inlocuieste regula controlerului.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
```

Garda (`api/src/auth/roles.guard.ts`):

```ts
// A doua garda globala: ruleaza dupa AuthGuard, deci utilizatorul este deja cunoscut.
// 401 = nu stim cine esti (AuthGuard); 403 = stim cine esti, dar nu ai voie (RolesGuard).
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // regula metodei, daca exista, altfel regula controlerului
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [context.getHandler(), context.getClass()]);
    if (!roles) return true; // fara @Roles: orice utilizator autentificat

    const { user } = context.switchToHttp().getRequest<AuthRequest>();
    if (!user || !roles.includes(user.rol)) {
      throw new ForbiddenException('Nu aveți dreptul să faceți această operație');
    }
    return true;
  }
}
```

În `AuthModule`, a doua gardă globală se înregistrează **după** prima. Gărzile globale rulează în ordinea înregistrării, iar `RolesGuard` are nevoie de `request.user`, pus de `AuthGuard`:

```ts
{ provide: APP_GUARD, useClass: AuthGuard },
// a doua garda globala (capitolul 10): rolurile. Gardile ruleaza in ordinea inregistrarii.
{ provide: APP_GUARD, useClass: RolesGuard },
```

Regulile, pe controlere (`api/src/students/students.controller.ts`):

```ts
// capitolul 10: secretariatul si profesorii vad studentii; doar secretariatul ii modifica
@Roles('secretariat', 'profesor')
@Controller('studenti')
export class StudentsController {
  ...
  @Roles('secretariat')
  @Post()
  create(@Body() dto: CreateStudentDto) { ... }
```

La fel, `@Roles('secretariat')` pe `EnrolmentsController`, iar `CatalogController` are `@Roles('secretariat', 'profesor')` pe clasă și `@Roles('profesor')` pe `saveGrades`.

> [!NOTE]
> **Observație: `enum` față de tipurile literale**
> TypeScript are și `enum Role { Secretariat = 'secretariat', ... }`. Spre deosebire de restul tipurilor, un `enum` **produce cod JavaScript** (un obiect), deci nu este „doar tip”. De aceea nu are loc în `shared/`: pachetul comun conține doar tipuri, importate cu `import type`, care dispar la compilare; un `enum` ar trebui importat ca valoare, iar `shared/` ar deveni cod de rulat, cu pasul lui de compilare. În plus, interfața web este compilată cu opțiunea `erasableSyntaxOnly`, care interzice construcțiile ce nu se pot șterge pur și simplu la compilare (`enum` este una dintre ele). Uniunea `'secretariat' | 'profesor' | 'student'` dă același lucru: o mulțime fixă de valori, verificată la compilare. În plus, păstrează valorile ca texte simple, exact ca în baza de date și în JSON.

### Rezultat

```text
PS> curl.exe -i -X PATCH http://localhost:3000/api/studenti/8 -H "Authorization: Bearer $tokenProfesor" -H "content-type: application/json" -d '{\"email\":\"x@y.ro\"}'
HTTP/1.1 403 Forbidden
Content-Type: application/json; charset=utf-8

{"message":"Nu aveți dreptul să faceți această operație","error":"Forbidden","statusCode":403}
PS> curl.exe http://localhost:3000/api/studenti -H "Authorization: Bearer $tokenStudent"
{"message":"Nu aveți dreptul să faceți această operație","error":"Forbidden","statusCode":403}
```

(`$tokenProfesor` și `$tokenStudent` sunt tokenurile primite la autentificarea conturilor `profesor` și `ioana.andries`.)

## 10.2 Decoratorul `@CurrentUser()` și „Situația mea”

### Teorie

O metodă care are nevoie de utilizatorul autentificat îl găsea, în capitolul 9, în obiectul cererii: `@Req() request`, apoi `request.user`. NestJS permite **decoratori de parametru** proprii, construiți cu `createParamDecorator`: `@CurrentUser() user` dă metodei direct utilizatorul. Metoda devine mai scurtă și nu mai depinde de obiectul cererii Express, iar locul din care se ia utilizatorul este scris o singură dată.

Ruta „Situația mea” arată de ce contează de **unde** vine cheia studentului. O rută `GET /api/studenti/:id` permisă studenților ar fi greșită: studentul 1 ar putea cere `/api/studenti/2` și ar vedea notele colegului. Cheia trebuie luată din **contul autentificat**, nu din adresă.

### În proiect

`api/src/auth/current-user.decorator.ts`:

```ts
// @CurrentUser(): un parametru al metodei primeste utilizatorul autentificat (pus de AuthGuard
// in request.user). Metoda nu mai are nevoie de tot obiectul cererii (@Req).
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => context.switchToHttp().getRequest<AuthRequest>().user,
);
```

`GET /api/autentificare/eu` îl folosește: `me(@CurrentUser() user: AuthUser) { return user; }`.

Controlerul nou `api/src/students/my-record.controller.ts`, în modulul studenților:

```ts
@ApiTags('studenti')
@Controller('situatia-mea')
export class MyRecordController {
  constructor(private readonly students: StudentsService) {}

  // GET /api/situatia-mea: fisa studentului legat de contul autentificat.
  // Cheia studentului vine din cont, nu din adresa: un student nu poate cere fisa altuia.
  @Roles('student')
  @Get()
  findMine(@CurrentUser() user: AuthUser) {
    // pentru rolul student, pk_student exista mereu (constrangerea ck_utilizatori_student)
    return this.students.findOne(user.pk_student!);
  }
}
```

Metoda refolosește `StudentsService.findOne` din capitolul 4: aceeași fișă, cu mediile calculate.

> [!NOTE]
> **Observație: operatorul `!` (non-null)**
> `user.pk_student` are tipul `number | null`. `user.pk_student!` îi spune lui TypeScript „aici valoarea sigur nu este `null`”. Este o promisiune făcută de programator, nu o verificare: dacă promisiunea este falsă, eroarea apare abia la rulare. O folosim doar când știm motivul. Aici motivul este dublu: `@Roles('student')` lasă să treacă doar studenții, iar constrângerea `ck_utilizatori_student` garantează că un student are `pk_student`.

### Rezultat

```text
LOG [RoutesResolver] MyRecordController {/api/situatia-mea}: +0ms
LOG [RouterExplorer] Mapped {/api/situatia-mea, GET} route +1ms
```

```text
PS> curl.exe http://localhost:3000/api/situatia-mea -H "Authorization: Bearer $tokenStudent"
{"pk_student":1,"nume_student":"Andrieș","prenume_student":"Ioana","nr_matricol":1001,"data_nasterii":"2004-03-12T00:00:00.000Z","email":"ioana.andries@student.exemplu.ro","studenti_grupe":[{"pk_student_grupa":1,"pk_student":1,"pk_grupa":1,"pk_an_universitar":1,"ani_universitari":{...
```

## 10.3 Interfața în funcție de rol

### Teorie

Interfața arată fiecărui rol doar ce poate folosi: legăturile din meniu, cardurile de pe pagina de start, butoanele „Student nou”, „Modifică datele” și „Șterge studentul”, câmpurile notelor. Pentru o pagină la care rolul nu are acces, `RequireAuth` primește lista rolurilor permise și afișează „Acces interzis”.

> [!IMPORTANT]
> Ca în capitolul 9, interfața doar **ascunde**. Regulile adevărate sunt cele de pe server: un profesor care trimite singur `PATCH /api/studenti/8` (cu `curl`) primește tot `403`. Regulile din interfață trebuie să fie **aceleași** cu cele ale serverului. Altfel, utilizatorul vede butoane care dau eroare sau nu vede funcții la care are dreptul.

### În proiect

`web/src/roles.ts` folosește același tip `Role` din `shared/`. Lista `ROLES` este o valoare (meniul are nevoie de ea), deci stă aici, verificată tot cu `satisfies`:

```ts
import type { AuthUser, Role } from '@estudent/shared'

export const ROLES = ['secretariat', 'profesor', 'student'] as const satisfies readonly Role[]

// Numele afisate. Record<Role, string> cere cate o valoare pentru FIECARE rol:
// un rol nou, adaugat in ROLES, da eroare de compilare aici pana primeste numele lui.
export const ROLE_LABELS: Record<Role, string> = {
  secretariat: 'Secretariat',
  profesor: 'Profesor',
  student: 'Student',
}

// Are utilizatorul unul dintre rolurile date?
export function hasRole(user: AuthUser | null, ...roles: readonly Role[]): boolean {
  return user !== null && roles.includes(user.rol)
}
```

Ca să vedeți cât protejează tipul comun: dacă în `shared/src/auth.ts` câmpul ar rămâne `rol: string`, compilarea interfeței s-ar opri în trei locuri (`npx tsc -b` în `web/`):

```text
src/components/Layout.tsx(32,37): error TS7053: Element implicitly has an 'any' type because expression of type 'string' can't be used to index type 'Record<Role, string>'.
src/components/RequireAuth.tsx(22,54): error TS7053: Element implicitly has an 'any' type because expression of type 'string' can't be used to index type 'Record<Role, string>'.
src/roles.ts(20,42): error TS2345: Argument of type 'string' is not assignable to parameter of type 'Role'.
```

Meniul este o listă de date, filtrată după rol (`web/src/components/Layout.tsx`):

```tsx
const MENU: { to: string; label: string; roles: readonly Role[] }[] = [
  { to: '/', label: 'Acasă', roles: ROLES },
  { to: '/studenti', label: 'Studenți', roles: ['secretariat', 'profesor'] },
  { to: '/inscrieri', label: 'Înscrieri', roles: ['secretariat'] },
  { to: '/catalog', label: 'Catalog', roles: ['secretariat', 'profesor'] },
  { to: '/situatia-mea', label: 'Situația mea', roles: ['student'] },
]
...
{MENU.filter((m) => hasRole(user, ...m.roles)).map((m) => (
  <NavLink key={m.to} to={m.to} end={m.to === '/'}>{m.label}</NavLink>
))}
```

Rutele primesc aceleași reguli ca serverul (`web/src/App.tsx`):

```tsx
<Route element={<RequireAuth />}>
  <Route index element={<HomePage />} />
  {/* capitolul 10: paginile fiecarui rol (aceleasi reguli ca pe server) */}
  <Route element={<RequireAuth roles={['secretariat', 'profesor']} />}>
    <Route path="studenti" element={<StudentsPage />} />
    <Route path="studenti/:id" element={<StudentPage />} />
    <Route path="catalog" element={<CatalogPage />} />
  </Route>
  <Route element={<RequireAuth roles={['secretariat']} />}>
    <Route path="studenti/nou" element={<StudentFormPage />} />
    <Route path="studenti/:id/modifica" element={<StudentFormPage />} />
    <Route path="inscrieri" element={<EnrolmentsPage />} />
  </Route>
  <Route element={<RequireAuth roles={['student']} />}>
    <Route path="situatia-mea" element={<MyRecordPage />} />
  </Route>
</Route>
```

Afișarea condiționată din capitolul 4 ascunde butoanele: `{hasRole(user, 'secretariat') && (<div className="butoane">...</div>)}` în `StudentPage` și în `StudentsPage`. `CatalogEditor` calculează `canEdit = hasRole(useAuth().user, 'profesor')`. Pentru ceilalți, `GradesTable` primește `readOnly`: notele se văd, dar nu se pot schimba, iar zona de salvare dispare.

`web/src/pages/MyRecordPage.tsx` cere `/api/situatia-mea` și refolosește `StudentInfo` și `EnrollmentCard` din capitolul 4, fără butoane.

### Rezultat

Contul `ioana.andries`: meniul are doar „Acasă” și „Situația mea”.

![„Situația mea”, pentru studenta Ioana Andrieș](img/10-situatia-mea.png)

Același cont, la adresa `/studenti`:

![Acces interzis pentru un student](img/10-acces-interzis.png)

Contul `profesor` vede fișa unui student, fără „Modifică datele” și „Șterge studentul”, și nu are „Înscrieri” în meniu:

![Fișa studentei Adelina Iacob, văzută de profesor](img/10-fisa-profesor.png)

Contul `secretariat` vede catalogul doar pentru citire:

![Catalogul văzut de secretariat](img/10-catalog-secretariat.png)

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

Autentificați-vă pe rând cu `secretariat`, `profesor` și `ioana.andries` (parola `estudent2026`) și verificați:

- `ioana.andries`: meniul are doar „Acasă” și „Situația mea”, iar `http://localhost:5173/situatia-mea` arată fișa ei (prima captură din 10.3). Scrieți direct adresa `http://localhost:5173/studenti`: „Acces interzis” (a doua captură din 10.3).
- `profesor`: fișa unui student (de exemplu `http://localhost:5173/studenti/8`) nu are „Modifică datele” și „Șterge studentul”, iar meniul nu are „Înscrieri” (10.3). În catalog, notele se pot introduce și salva.
- `secretariat`: vede butoanele studenților și „Înscrieri”, dar catalogul doar pentru citire (ultima captură din 10.3).
- Cu `curl.exe`: `PATCH /api/studenti/8` cu tokenul profesorului și `GET /api/studenti` cu tokenul studentei dau `403 Forbidden`, iar `GET /api/situatia-mea` cu tokenul studentei întoarce fișa ei (cererile din 10.1 și 10.2). La pornirea serverului, jurnalul arată ruta `MyRecordController` (10.2).

## Greșeli frecvente

| Simptomul | Cauza |
|---|---|
| toate cererile primesc `403`, chiar și pentru secretariat | `RolesGuard` este înregistrată înaintea lui `AuthGuard` și nu găsește `request.user` |
| `@Roles('secretariat')` pe `create` nu are efect: profesorul poate adăuga studenți | garda citește doar clasa (`getClass()`) sau folosește `getAllAndMerge`, care unește rolurile metodei cu cele ale clasei, în loc de `getAllAndOverride` |
| `Argument of type '"admin"' is not assignable to parameter of type 'Role'` | un rol scris greșit în `@Roles(...)`: tipul `Role` acceptă doar cele trei valori |
| `This syntax is not allowed when 'erasableSyntaxOnly' is enabled` în `web/` | s-a folosit `enum`; se folosește uniunea de texte `Role` din `shared/` (și o listă `as const` unde e nevoie de valori) |
| un buton apare, dar dă `403` | regulile din interfață diferă de cele de pe server |
| `Cannot read properties of null` în „Situația mea” | contul cu rolul `student` nu are `pk_student` (constrângerea `ck_utilizatori_student` lipsește din bază) |

## Lucrează singur

Pornind de la `etapa-10`:

1. În „Situația mea”, afișați sub anii universitari media ponderată a tuturor notelor studentului și totalul creditelor obținute, calculate în interfață (refolosiți ideea funcțiilor din `api/src/students/average.ts`).
2. Pregătiți capitolul 11: adăugați ruta `GET /api/rapoarte/distributia-notelor?an=`, care întoarce, pentru fiecare notă de la 1 la 10, câte note de acea valoare s-au dat în anul universitar ales (Prisma `groupBy`). Notele fără apariții au numărul 0. Acces: secretariat și profesor. Interfața din `etapa-11` desenează grafice cu Recharts (capitolul 11, secțiunea 11.3): codul etapei următoare îl folosește, deci instalați-l întâi, din rădăcină: `npm install recharts -w web`. Verificați pornind aplicația (cu tokenul secretariatului, ruta întoarce câte o valoare pentru fiecare notă de la 1 la 10; cu tokenul studentei, `403 Forbidden`) și comparați cu soluția: `git diff etapa-10 etapa-11 -- api/src web/src shared`.

## Întrebări de verificare

1. Care este diferența dintre `401` și `403`? Cine le dă în aplicația noastră?
2. Ce face `getAllAndOverride` când `@Roles` apare și pe controler, și pe metodă?
3. De ce `RolesGuard` trebuie să ruleze după `AuthGuard`?
4. De ce „Situația mea” este o rută separată și nu `GET /api/studenti/:id` permisă studenților?
5. Ce avantaj are `@CurrentUser()` față de `@Req()`?
6. Unde este definit tipul `Role`, la ce folosește `satisfies` în `ROLES` și de ce nu folosim `enum`?
7. Ascunderea butoanelor în interfață protejează datele?

<details>
<summary>Răspunsuri</summary>

1. `401`: serverul nu știe cine trimite cererea (lipsește tokenul sau nu este valid); o dă `AuthGuard`. `403`: utilizatorul este cunoscut, dar rolul lui nu are dreptul; o dă `RolesGuard`. După un `401` are sens o nouă autentificare, după un `403` nu.
2. Caută întâi pe metodă și, dacă găsește, folosește doar regula metodei; altfel folosește regula controlerului. Astfel, `@Roles('secretariat')` pe `create` înlocuiește `@Roles('secretariat', 'profesor')` de pe `StudentsController`.
3. Pentru că are nevoie de rolul utilizatorului, adică de `request.user`, pus de `AuthGuard`. Gărzile globale rulează în ordinea înregistrării în `providers`.
4. Cheia studentului trebuie luată din contul autentificat. Cu `/api/studenti/:id`, un student ar putea cere fișa oricărui coleg doar schimbând numărul din adresă.
5. Metoda primește direct utilizatorul, cu tipul `AuthUser`. Nu mai depinde de obiectul cererii Express, iar locul din care se ia utilizatorul este scris o singură dată, în decorator.
6. În `shared/src/auth.ts`, ca uniunea `'secretariat' | 'profesor' | 'student'`, comună serverului și interfeței. `satisfies readonly Role[]` verifică faptul că fiecare valoare din listă este un rol, fără să schimbe tipul listei. Un `enum` produce cod JavaScript: nu poate sta în `shared/`, care conține doar tipuri, iar `erasableSyntaxOnly` îl interzice în `web/`. Uniunea dă aceeași verificare, cu valori text simple, ca în baza de date și în JSON.
7. Nu. Oricine poate trimite cereri direct la server. Interfața doar îi arată utilizatorului ce poate face; protecția este dată de gărzile serverului.

</details>

## Ce s-a schimbat

```powershell
git diff etapa-09 etapa-10 --stat
```

La tag-uri sunt doar fișierele aplicației (codul și `README.md`), deci lista nu mai conține lecția, capturile și documentul Word: acestea sunt pe site și în release-ul etapei. Ultima linie a ieșirii:

```text
 25 files changed, 288 insertions(+), 57 deletions(-)
```

Pe scurt:

- `shared/`: tipul `Role` și `AuthUser.rol: Role` (`shared/src/auth.ts`);
- `api/`:
  - în `src/auth/`: `role.ts` (lista `ROLES` cu `satisfies`), `@Roles()`, `RolesGuard` (a doua gardă globală), `@CurrentUser()`;
  - regulile pe `StudentsController`, `EnrolmentsController` și `CatalogController`;
  - `MyRecordController` (`GET /api/situatia-mea`).
- `web/`:
  - `roles.ts`, `RequireAuth` cu roluri, meniul și cardurile după rol;
  - butoanele ascunse în `StudentsPage` și `StudentPage`, catalogul doar pentru citire (`GradesTable` cu `readOnly`);
  - pagina `MyRecordPage`.
