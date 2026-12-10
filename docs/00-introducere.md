# 0. Introducere: aplicația eStudent și mediul de lucru

## Obiectivul etapei

Instalăm de la zero tot ce ne trebuie pentru curs: Git, Node.js, Visual Studio Code și Docker. Pornim apoi baza de date **eStudent** (PostgreSQL, într-un container Docker), creată și populată automat din scripturile proiectului, și o interogăm. La final, calculatorul este pregătit pentru capitolul 1, în care scriem primul server și prima pagină.

## Ce trebuie să știi dinainte

Nimic din alte cursuri. Este suficient să știi să lucrezi cu fișiere și foldere și să deschizi o fereastră de comandă (**PowerShell** în Windows, **Terminal** în macOS și Linux). Toate comenzile din curs se scriu în această fereastră.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - instalezi Git, Node.js 24, VS Code și Docker Desktop și verifici fiecare instalare;
> - descarci codul cursului la etapa `etapa-00`;
> - pornești baza de date cu o singură comandă și o interoghezi cu `psql`;
> - rulezi testele proiectului.

## 0.1 Aplicația eStudent

**eStudent** este aplicația web a unei facultăți: păstrează studenții, grupele, disciplinele și notele. O vor folosi trei categorii de utilizatori:

- **secretariatul** – adaugă și modifică studenți, îi înscrie în grupe la începutul anului universitar;
- **profesorul** – trece notele în catalog;
- **studentul** – își vede situația școlară (notele și media).

O construim pas cu pas, în 14 capitole. Fiecare capitol se termină cu ceva **care merge**: o pagină nouă, un formular, un raport. În același timp, fiecare capitol explică un concept al serverului (**NestJS**) și unul al interfeței (**React** cu **Vite**), puse în paralel.

| Cap. | Ce adăugăm în aplicație | NestJS | React / Vite |
|---|---|---|---|
| 1 | pagina de start și ruta `/api/stare` | module, controlere, rute | proiectul Vite, componente, JSX |
| 2 | structura facultății, din baza de date | servicii, injectarea dependențelor, Prisma | starea, efectele, `fetch` |
| 3 | lista studenților, cu căutare și paginare | parametri de interogare, pipe-uri | React Router |
| 4 | fișa studentului: note și medie | parametri de rută, excepții, relații | parametrii din URL, compunerea componentelor |
| 5 | formularele „Student nou” și „Modifică” | DTO-uri și validare | formulare controlate |
| 6 | ștergerea, erorile, documentația API-ului | filtre de excepții, Swagger | TanStack Query |
| 7 | catalogul: introducerea notelor | logica de business, teste unitare | liste dependente, testele componentelor |
| 8 | înscrierea în anul universitar nou | tranzacții | componente reutilizabile |
| 9 | autentificarea | JWT, gărzi | Context, rute protejate |
| 10 | roluri: secretariat, profesor, student | autorizarea pe roluri | interfața după rol |
| 11 | rapoarte și grafice | agregări, SQL scris de mână | grafice, `useMemo` |
| 12 | import și export CSV | interceptoare, fișiere | încărcarea și descărcarea fișierelor |
| 13 | toată aplicația într-o comandă | configurarea | build-ul de producție |
| 14 | securitate și teste end-to-end | middleware, limitarea cererilor | Playwright |

## 0.2 Arhitectura aplicației

### Teorie

O aplicație web are de obicei trei părți, fiecare cu rolul ei:

1. **Interfața** (*front-end*) rulează în browser. Afișează pagini, preia ce scrie utilizatorul și cere date de la server.
2. **Serverul** (*back-end*, numit și **API** – *Application Programming Interface*, interfața de programare) primește cereri **HTTP**, aplică regulile aplicației (de exemplu „nota este între 1 și 10”) și răspunde cu date în format **JSON**.
3. **Baza de date** păstrează datele. Numai serverul vorbește cu ea, în limbajul **SQL**.

**HTTP** este protocolul prin care browserul și serverul schimbă mesaje: o *cerere* (metoda `GET`, `POST`, `PATCH`, `DELETE` și o adresă, de exemplu `/api/studenti`) și un *răspuns* (un cod de stare, de exemplu `200 OK` sau `404 Not Found`, și un conținut). **JSON** (*JavaScript Object Notation*) este formatul textului din răspuns:

```json
{ "pk_student": 1, "nume_student": "Andrieș", "prenume_student": "Ioana" }
```

### În proiect

![Arhitectura aplicației eStudent](img/00-arhitectura.png)

Repository-ul are câte un folder pentru fiecare parte:

| Folder | Ce conține | Apare în |
|---|---|---|
| `sql/` | scripturile care creează și populează baza de date | etapa 0 |
| `api/` | serverul NestJS | capitolul 1 |
| `web/` | interfața React + Vite | capitolul 1 |
| `docs/` | lecțiile (câte un fișier pe capitol) | etapa 0 |
| `tests/` | testele de structură și ale bazei de date, scriptul care rulează toate testele | etapa 0 |

Toate cele trei părți folosesc **TypeScript**: JavaScript cu tipuri. Același limbaj în browser și pe server înseamnă mai puține lucruri de învățat.

### Rezultat

La sfârșitul acestei etape funcționează doar a treia parte, baza de date. Celelalte două le scriem începând cu capitolul 1.

## 0.3 Instalarea programelor

Instalăm patru programe. Pentru fiecare, după instalare, deschidem o fereastră **nouă** de PowerShell (ca să vadă programul nou instalat) și verificăm versiunea.

| Program | De unde | Ce verificăm |
|---|---|---|
| **Git** – păstrează istoria codului | https://git-scm.com | `git --version` |
| **Node.js 24 LTS** – rulează JavaScript/TypeScript în afara browserului; vine cu **npm**, managerul de pachete | https://nodejs.org (varianta LTS) | `node -v`, `npm -v` |
| **Visual Studio Code** – editorul | https://code.visualstudio.com | se deschide |
| **Docker Desktop** – rulează containere (aici, serverul PostgreSQL) | https://www.docker.com/products/docker-desktop | `docker --version` |

Rezultatul verificărilor pe calculatorul pe care s-a scris cursul:

```text
PS> git --version
git version 2.51.1.windows.1
PS> node -v
v24.14.1
PS> npm -v
11.11.0
PS> docker --version
Docker version 29.10.1, build c48360f
```

Versiunile voastre pot fi puțin mai noi; contează să fie Node.js **24** (sau mai nou) și ca Docker să răspundă.

> [!TIP]
> **Extensii recomandate pentru VS Code:** *Prisma* (colorează fișierele `.prisma`), *Docker*, *ESLint* sau *Oxc* (verifică codul), *Prettier* (aranjează codul). Le instalați din bara din stânga, iconița **Extensions**.

> [!WARNING]
> **Docker Desktop în Windows** folosește **WSL 2** (*Windows Subsystem for Linux*). La prima pornire, Docker poate cere instalarea lui WSL și o repornire a calculatorului. După pornire, iconița balenei din bara de jos trebuie să arate „Docker Desktop is running”. Fără Docker pornit, comenzile `docker` dau eroarea `cannot connect to the Docker daemon`.

> [!NOTE]
> **Observație: ce este un container**
> Un **container** este un program împachetat împreună cu tot ce are nevoie ca să ruleze (biblioteci, configurare), izolat de restul calculatorului. Pornim PostgreSQL dintr-o **imagine** gata făcută (`postgres:18`), fără să-l instalăm în Windows. Dacă stricăm ceva, ștergem containerul și pornim altul, identic.

## 0.4 Descărcarea codului

Codul cursului este pe GitHub. Fiecare etapă are o **etichetă** (*tag*) Git: `etapa-00`, `etapa-01` și așa mai departe. O etichetă marchează starea exactă a codului la sfârșitul unei etape.

```powershell
git clone https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs.git
cd eStudent-Aplicatie-curs
git checkout etapa-00
```

`git checkout etapa-00` aduce fișierele exact ca la sfârșitul etapei 0. Mai târziu, `git checkout etapa-05` le aduce ca la sfârșitul capitolului 5. Fără Git, codul unei etape se poate descărca și ca arhivă ZIP, din pagina **Releases** a repository-ului.

> [!TIP]
> **Lucrați pe o ramură proprie.** După `git checkout etapa-NN`, Git spune că sunteți în starea *detached HEAD*. Dacă vreți să scrieți cod pornind de acolo, creați o ramură: `git switch -c lucrul-meu`.

Deschideți folderul în VS Code: `code .` (punctul înseamnă „folderul curent”).

## 0.5 Baza de date eStudent

### Teorie

Baza de date are **9 tabele**, cu aceleași nume ca în cursul *Baze de date și limbajul SQL* (schema STUD). Cine a urmat acel curs o recunoaște; cine nu, o descoperă aici.

![Schema bazei de date eStudent](img/00-baza-de-date.png)

- **Structura facultății:** `domenii` → `specializari` → `grupe`. O grupă aparține unei specializări și unui an de studiu (`ani_studiu`: I–IV).
- **Planul de învățământ:** `discipline`. O disciplină aparține unei specializări și unui an de studiu, are un semestru (1 sau 2), credite și un tip: `OB` obligatorie, `OP` opțională, `FC` facultativă.
- **Studenții:** `studenti`, cu datele personale.
- **Înscrierile:** `studenti_grupe` leagă un student de o grupă, într-un an universitar (`ani_universitari`: 2024-2025, 2025-2026, 2026-2027). Constrângerea `uk_stud_grupe_an` spune că un student este într-o singură grupă într-un an universitar. Un student care trece în anul următor primește o înscriere nouă.
- **Notele:** `note`. O notă aparține unei **înscrieri** (nu direct studentului) și unei discipline. Astfel știm în ce an universitar și în ce grupă a fost obținută nota. Constrângerea `ck_note_interval` acceptă doar note de la 1 la 10.

Cheile primare sunt coloane `pk_...` generate automat (`GENERATED BY DEFAULT AS IDENTITY`): baza alege valorile 1, 2, 3, ... în ordinea inserării.

### În proiect

Baza se creează din trei scripturi, în ordine:

| Script | Ce face |
|---|---|
| `sql/01_schema.sql` | creează cele 9 tabele, cu constrângerile, indecșii și comentariile |
| `sql/02_date.sql` | inserează datele de lucru: 20 de studenți, 6 grupe, 11 discipline, 35 de înscrieri, 65 de note |
| `sql/03_utilizator_aplicatie.sql` | creează contul `estudent_app`, cu care se va conecta serverul |

Un fragment din `sql/01_schema.sql`:

```sql
CREATE TABLE note (
    pk_nota          integer GENERATED BY DEFAULT AS IDENTITY,
    pk_student_grupa integer  NOT NULL,
    pk_disciplina    integer  NOT NULL,
    nota             smallint NOT NULL,
    data_examen      date     NOT NULL DEFAULT CURRENT_DATE,
    CONSTRAINT pk_note PRIMARY KEY (pk_nota),
    CONSTRAINT fk_note_stud_grupa FOREIGN KEY (pk_student_grupa) REFERENCES studenti_grupe (pk_student_grupa),
    CONSTRAINT fk_note_disciplina FOREIGN KEY (pk_disciplina) REFERENCES discipline (pk_disciplina),
    -- o singura nota (finala) pe disciplina, pentru o inscriere intr-un an universitar
    CONSTRAINT uk_note_stud_disc UNIQUE (pk_student_grupa, pk_disciplina),
    CONSTRAINT ck_note_interval CHECK (nota BETWEEN 1 AND 10)
);
```

> [!NOTE]
> **Observație: Oracle și PostgreSQL**
> Cursul de baze de date folosește Oracle. Aici folosim **PostgreSQL**, un sistem gratuit și ușor de pornit în Docker. Diferențele din scripturi sunt mici: `VARCHAR2` devine `varchar`, `NUMBER` devine `integer` sau `smallint`, `SYSDATE` devine `CURRENT_DATE`. Numele tabelelor, ale coloanelor și ale constrângerilor sunt aceleași.

### Rezultat

Datele sunt alese ca să avem situații interesante pentru aplicație: o studentă care repetă anul (Moisă Cristina), un student transferat (Hogaș Ionel), un student fără nicio înscriere (Condurache George), studenți fără email sau fără număr matricol și note sub 5.

## 0.6 Pornirea bazei de date

### Teorie

**Docker Compose** pornește unul sau mai multe containere descrise într-un fișier, `docker-compose.yml`. Imaginea oficială PostgreSQL are o regulă utilă: la **prima** pornire, când volumul de date este gol, rulează în ordine alfabetică toate scripturile `.sql` din folderul `/docker-entrypoint-initdb.d`. Noi montăm acolo folderul `sql/` al proiectului, deci baza se creează și se populează singură.

Datele stau într-un **volum** Docker (`estudent-app-date`), care rămâne și după oprirea containerului. Scripturile **nu** mai rulează la pornirile următoare.

### În proiect

Fragmentul important din `docker-compose.yml`:

```yaml
services:
  db:
    image: postgres:18
    container_name: estudent-app-db
    environment:
      POSTGRES_DB: estudent
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD:-postgres}     # doar pentru laboratorul local
    ports:
      # doar pe calculatorul local (127.0.0.1); alt port: DB_PORT=5441 in fisierul .env
      - "127.0.0.1:${DB_PORT:-5440}:5432"
    volumes:
      - estudent-app-date:/var/lib/postgresql         # datele bazei (persista intre reporniri)
      - ./sql:/docker-entrypoint-initdb.d:ro          # scripturile rulate la prima pornire
```

- `ports` publică portul 5432 al containerului pe portul **5440** al calculatorului, doar pentru `127.0.0.1` (adică doar de pe calculatorul nostru, nu din rețea). Am ales 5440 ca să nu intrăm în conflict cu un PostgreSQL instalat deja, care folosește de obicei 5432.
- `${DB_PORT:-5440}` înseamnă „valoarea variabilei `DB_PORT`, iar dacă lipsește, 5440”. Variabila se poate pune într-un fișier `.env` lângă `docker-compose.yml` (modelul este `.env.example`).

Pornim baza din folderul proiectului:

```powershell
docker compose up -d db
docker compose ps
```

`-d` (*detached*) lasă containerul să ruleze în fundal.

### Rezultat

```text
NAME              IMAGE         STATUS                   PORTS
estudent-app-db   postgres:18   Up 6 minutes (healthy)   127.0.0.1:5440->5432/tcp
```

`healthy` apare după câteva secunde, când scripturile au rulat. În jurnalul containerului (`docker logs estudent-app-db`) se văd scripturile:

```text
/usr/local/bin/docker-entrypoint.sh: running /docker-entrypoint-initdb.d/01_schema.sql
/usr/local/bin/docker-entrypoint.sh: running /docker-entrypoint-initdb.d/02_date.sql
/usr/local/bin/docker-entrypoint.sh: running /docker-entrypoint-initdb.d/03_utilizator_aplicatie.sql
```

> [!WARNING]
> **Port ocupat.** Dacă `docker compose up` spune `port is already allocated` sau `bind: address already in use`, portul 5440 este folosit de alt program. Creați fișierul `.env` cu `DB_PORT=5441` (sau alt port liber) și porniți din nou. Țineți minte portul: serverul din capitolul 2 trebuie să-l folosească.

## 0.7 Interogarea bazei cu psql

### Teorie

**psql** este clientul în linie de comandă al PostgreSQL. Îl avem deja în container, deci nu instalăm nimic: îl pornim cu `docker exec` („execută o comandă în containerul care rulează”). Câteva comenzi psql (încep cu `\`):

| Comandă | Ce face |
|---|---|
| `\dt` | lista tabelelor |
| `\d studenti` | structura unei tabele |
| `\q` | ieșire |

### În proiect

```powershell
docker exec -it estudent-app-db psql -U postgres -d estudent
```

`-it` deschide o sesiune interactivă; `-U postgres` este utilizatorul, `-d estudent` baza.

### Rezultat

```text
estudent=# \dt
                List of tables
 Schema |       Name       | Type  |  Owner
--------+------------------+-------+----------
 public | ani_studiu       | table | postgres
 public | ani_universitari | table | postgres
 public | discipline       | table | postgres
 public | domenii          | table | postgres
 public | grupe            | table | postgres
 public | note             | table | postgres
 public | specializari     | table | postgres
 public | studenti         | table | postgres
 public | studenti_grupe   | table | postgres
(9 rows)
```

Grupele, cu specializarea, anul de studiu și numărul de studenți înscriși în anul universitar 2025-2026 (`pk_an_universitar = 2`):

```sql
SELECT g.cod_grupa, sp.cod_specializare, a.cod_an_studiu, count(sg.pk_student) AS studenti
  FROM grupe g
  JOIN specializari sp USING (pk_specializare)
  JOIN ani_studiu a USING (pk_an_studiu)
  LEFT JOIN studenti_grupe sg ON sg.pk_grupa = g.pk_grupa AND sg.pk_an_universitar = 2
 GROUP BY g.cod_grupa, sp.cod_specializare, a.cod_an_studiu
 ORDER BY g.cod_grupa;
```

```text
 cod_grupa | cod_specializare | cod_an_studiu | studenti
-----------+------------------+---------------+----------
 6301      | IAIE             | 3             |        0
 6302      | IAD              | 3             |        2
 6401      | IAIE             | 4             |        3
 6402      | IAIE             | 4             |        3
 6403      | IAD              | 4             |        6
 6404      | EPAE             | 4             |        0
(6 rows)
```

Notele unei studente, în ordinea examenelor (prin înscrierile ei):

```sql
SELECT s.nume_student || ' ' || s.prenume_student AS student, d.denumire_disciplina, n.nota
  FROM note n
  JOIN studenti_grupe sg USING (pk_student_grupa)
  JOIN studenti s USING (pk_student)
  JOIN discipline d USING (pk_disciplina)
 WHERE s.pk_student = 1
 ORDER BY n.data_examen;
```

```text
    student    |       denumire_disciplina       | nota
---------------+---------------------------------+------
 Andrieș Ioana | Programare orientată pe obiecte |    9
 Andrieș Ioana | Rețele de calculatoare          |   10
 Andrieș Ioana | Baze de date                    |   10
 Andrieș Ioana | Programare web                  |    9
(4 rows)
```

Aceste interogări le va face, începând cu capitolul 2, serverul nostru, iar rezultatul va apărea în pagini web.

## 0.8 Contul aplicației: principiul privilegiului minim

### Teorie

Contul `postgres` poate face orice: poate crea și șterge tabele, poate crea alți utilizatori. Un server web nu are nevoie de atât; are nevoie doar să citească și să modifice date. **Principiul privilegiului minim** spune că fiecare program primește doar drepturile de care are nevoie. Dacă cineva găsește o greșeală în server și o exploatează, paguba rămâne mică.

### În proiect

`sql/03_utilizator_aplicatie.sql`:

```sql
CREATE ROLE estudent_app LOGIN PASSWORD 'estudent_app_parola';

GRANT CONNECT ON DATABASE estudent TO estudent_app;
GRANT USAGE ON SCHEMA public TO estudent_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO estudent_app;
-- coloanele IDENTITY folosesc secvente: aplicatia are nevoie de ele la INSERT
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO estudent_app;
```

### Rezultat

```text
PS> docker exec estudent-app-db psql -U estudent_app -d estudent -c "DROP TABLE note;"
ERROR:  must be owner of table note
```

> [!WARNING]
> **Parolele de laborator.** Parolele din acest repository (`postgres`, `estudent_app_parola`) sunt intenționat simple și publice: servesc doar pentru laboratorul de pe calculatorul vostru. Într-o instalare reală se aleg parole puternice și nu se pun în Git.

## 0.9 Testele proiectului

### Teorie

Un **test automat** este un program care verifică alt program și spune „trecut” sau „eșuat”. Cursul are teste pentru fiecare etapă. Când scrieți singuri etapa următoare (secțiunea „Lucrează singur”), verificați rezultatul cu testele din tag-ul următor.

### În proiect

Un singur script rulează toate testele, pe orice sistem: `tests/ruleaza.mjs`. El:

1. verifică structura proiectului (`tests/structura/`): fișierele și lecțiile;
2. pornește o bază de test **separată** (containerul `estudent-app-test`, portul 55440), creată din aceleași scripturi `sql/`, cu datele în memorie;
3. rulează verificările bazei (`tests/db/00_baza.sql`): numărul de linii, constrângerile, drepturile contului `estudent_app`;
4. din capitolul 1: rulează testele serverului și ale interfeței;
5. oprește și șterge baza de test. Baza voastră de lucru nu este atinsă.

```powershell
node tests/ruleaza.mjs
```

### Rezultat

```text
Testele de structura (tests/structura/):
  [OK]   00_repo.test.mjs
  [OK]   99_lectii.test.mjs
Pornesc baza de test (estudent-app-test, creata din sql/)...
Testele bazei de date (tests/db/):
  [OK]   00_baza.sql
TOATE TESTELE AU TRECUT.
```

## 0.10 Probleme frecvente

| Mesajul | Cauza | Soluția |
|---|---|---|
| `docker: command not found` / `'docker' is not recognized` | Docker nu este instalat sau fereastra a fost deschisă înainte de instalare | instalați Docker Desktop, deschideți o fereastră nouă |
| `cannot connect to the Docker daemon` / `open //./pipe/dockerDesktopLinuxEngine` | Docker Desktop nu este pornit | porniți Docker Desktop și așteptați „running” |
| `port is already allocated` | portul 5440 (sau 55440 la teste) este ocupat | `DB_PORT=5441` în `.env`; la teste, variabila `TEST_DB_PORT` |
| `Conflict. The container name "/estudent-app-db" is already in use` | există deja un container cu acest nume, de la o încercare anterioară | `docker rm -f estudent-app-db`, apoi `docker compose up -d db` |
| tabelele lipsesc sau datele sunt vechi după ce ați schimbat scripturile | scripturile rulează doar la prima pornire | `docker compose down -v` (șterge volumul!), apoi `docker compose up -d db` |

## 0.11 Documentul Word

Lecțiile sunt fișiere Markdown în `docs/`. Din ele se generează documentul Word al cursului, `word/eStudent-Aplicatie-curs.docx`, cu programul **pandoc** și scriptul `scripts/genereaza-word.ps1`. Documentul de la eticheta `etapa-NN` conține capitolele 0..N. Nu îl modificați de mână: se regenerează la fiecare etapă.

## Testează

```powershell
docker compose up -d db
docker compose ps
docker exec -it estudent-app-db psql -U postgres -d estudent -c "SELECT count(*) FROM studenti;"
node tests/ruleaza.mjs
```

Prima comandă pornește baza (prima dată descarcă imaginea `postgres:18`, aproximativ 150 MB). Interogarea trebuie să răspundă cu 20, iar testele trebuie să se termine cu `TOATE TESTELE AU TRECUT.`

## Lucrează singur

1. Scrieți în psql o interogare care afișează studenții grupei 6403 din anul universitar 2025-2026, ordonați după nume.
2. Pregătiți capitolul 1: pornind de la `etapa-00`, creați în folderul proiectului serverul NestJS (`npx @nestjs/cli@12 new api --package-manager npm --skip-git --strict`) și adăugați o rută `GET /api/stare` care răspunde cu un obiect JSON ce conține numele aplicației. Verificați cu testele din `etapa-01` (`git checkout etapa-01 -- tests`, apoi `node tests/ruleaza.mjs`).

## Întrebări de verificare

1. De ce interfața (browserul) nu se conectează direct la baza de date?
2. Ce se întâmplă cu datele dacă rulați `docker compose stop`? Dar `docker compose down -v`?
3. De ce notele sunt legate de `studenti_grupe` și nu direct de `studenti`?
4. Ce rol are contul `estudent_app` și de ce nu folosim `postgres` în aplicație?
5. Ce înseamnă `127.0.0.1:5440:5432` în `docker-compose.yml`?

<details>
<summary>Răspunsuri</summary>

1. Pentru securitate și pentru reguli: serverul verifică cine face cererea și ce are voie să facă, apoi trimite bazei doar interogările permise. Dacă browserul ar avea acces direct, oricine ar putea citi sau șterge orice, iar parola bazei ar ajunge la fiecare utilizator.
2. `stop` oprește containerul; datele rămân în volum și reapar la următoarea pornire. `down -v` șterge containerul **și** volumul: datele dispar, iar la următoarea pornire baza se recreează din scripturile `sql/`.
3. Pentru că o notă are sens doar într-un context: anul universitar și grupa în care studentul a dat examenul. Același student poate avea înscrieri în mai mulți ani (de exemplu, Moisă Cristina repetă anul III).
4. `estudent_app` poate doar citi și modifica date. Dacă serverul ar fi compromis, atacatorul nu ar putea șterge tabele sau crea utilizatori (principiul privilegiului minim).
5. Portul 5432 din container este publicat pe portul 5440 al calculatorului, doar pe adresa locală 127.0.0.1: baza este accesibilă de pe calculatorul nostru, dar nu și din rețea.

</details>
