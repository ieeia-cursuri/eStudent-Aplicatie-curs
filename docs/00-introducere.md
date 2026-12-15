# 0. Introducere: aplicația eStudent și mediul de lucru

## Obiectivul etapei

Instalăm de la zero tot ce ne trebuie pentru curs: Git, Node.js, Visual Studio Code și Docker. Pornim apoi baza de date **eStudent** (PostgreSQL, într-un container Docker), creată și populată automat din scripturile proiectului, și o interogăm. La final, calculatorul este pregătit pentru capitolul 1, în care scriem primul server și prima pagină.

## Ce trebuie să știi dinainte

Nimic din alte cursuri. Este suficient să știi să lucrezi cu fișiere și foldere și să deschizi o fereastră de comandă (**PowerShell** în Windows, **Terminal** în macOS și Linux). Toate comenzile din curs se scriu în această fereastră.

> [!IMPORTANT]
> **Obiectivele lucrării**
> - instalezi Git, Node.js 24, VS Code și Docker Desktop și verifici fiecare instalare;
> - descarci codul cursului la etapa `etapa-00`;
> - lucrezi pe o ramură proprie, îți salvezi munca cu commit-uri și pe GitHub și o compari cu soluția etapei;
> - pornești baza de date cu o singură comandă și o interoghezi cu `psql`.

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
| 7 | catalogul: introducerea notelor | logica de business în servicii | liste dependente, tabelul editabil |
| 8 | înscrierea în anul universitar nou | tranzacții | componente reutilizabile |
| 9 | autentificarea | JWT, gărzi | Context, rute protejate |
| 10 | roluri: secretariat, profesor, student | autorizarea pe roluri | interfața după rol |
| 11 | rapoarte și grafice | agregări, SQL scris de mână | grafice, `useMemo` |
| 12 | confirmarea adresei de email, prin serviciul web Brevo | provideri personalizați, apelul unui serviciu web (cheia API) | pagina deschisă din link, temporizatoare |
| 13 | toată aplicația într-o comandă | configurarea | build-ul de producție |
| 14 | securitatea și testarea aplicației | middleware, limitarea cererilor, teste unitare cu mock-uri, teste de API | teste de componente, teste end-to-end în browser |

În capitolele 1–13 verificăm fiecare funcționalitate pornind aplicația și folosind-o. Testarea automată (programe care verifică alte programe) are capitolul ei, 14, cu câteva teste demonstrative, alături de securitatea aplicației.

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

Codul are câte un folder pentru fiecare parte:

| Folder | Ce conține | Apare în |
|---|---|---|
| `api/` | serverul NestJS | capitolul 1 |
| `web/` | interfața React + Vite | capitolul 1 |
| `shared/` | tipurile comune serverului și interfeței (forma datelor trimise între ele) | capitolul 1 |
| `baza-si-teste/sql/` | scripturile care creează și populează baza de date | etapa 0 |
| `baza-si-teste/tests/`, `baza-si-teste/e2e/` | testele automate și scriptul care le rulează | capitolul 14 |

În rădăcină stau doar cele trei proiecte și fișierele care pornesc aplicația (`docker-compose.yml`, `package.json`, `.env.example`). Folderul `baza-si-teste/` adună ce nu face parte din aplicația propriu-zisă, dar îi trebuie ca să ruleze și să fie verificată: scripturile bazei de date și, în capitolul 14, testele. Lecțiile nu sunt printre fișierele codului: le citiți pe site-ul cursului și în documentul Word (secțiunea 0.4).

Toate cele trei părți folosesc **TypeScript**: JavaScript cu tipuri. Același limbaj în browser și pe server înseamnă mai puține lucruri de învățat.

Serverul și interfața stau în același repository, ca un **monorepo**: un singur depozit cu mai multe proiecte (`api`, `web`, `shared`), legate prin fișierul `package.json` din rădăcină. Pachetele tuturor se instalează cu un singur `npm install`, din rădăcină, iar forma datelor schimbate între server și interfață se scrie o singură dată, în `shared/`. Capitolul 1 arată cum se construiește.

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

Pe ramura `main` și la fiecare tag sunt **doar fișierele aplicației**: codul (`api/`, `web/`, `shared/`), scripturile bazei de date și testele (`baza-si-teste/`), fișierele de pornire și un `README.md` scurt. Lecțiile le citiți pe site-ul cursului, https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/, iar documentul Word al fiecărei etape îl descărcați din pagina **Releases**, https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/releases, de la release-ul etapei. Lecțiile, documentul Word și scripturile care le generează stau pe o ramură separată a repository-ului, `curs`, din care se generează `main` și tag-urile. Voi lucrați pe `main` și pe tag-uri: ramura `curs` nu vă trebuie.

> [!TIP]
> **Lucrați pe o ramură proprie.** După `git checkout etapa-NN`, Git spune că sunteți în starea *detached HEAD*. Dacă vreți să scrieți cod pornind de acolo, creați o ramură: `git switch -c lucrul-meu`. Secțiunea următoare, 0.5, explică pe larg ce înseamnă și cum vă salvați munca.

Deschideți folderul în VS Code: `code .` (punctul înseamnă „folderul curent”).

VS Code are și un **depanator** (*debugger*): oprește serverul sau pagina la o linie aleasă și vă arată valorile variabilelor în acel moment. Configurațiile pentru acest proiect sunt în `.vscode/launch.json` (pe ramura `main`) și apar în panoul **Run and Debug** (Ctrl+Shift+D). Le folosim din capitolul 1, unde secțiunea 1.10 le explică pe rând.

## 0.5 Cum lucrați cu etapele și cum vă salvați munca

Dacă folosiți Git pentru prima dată, citiți această secțiune înainte de capitolul 1. Ea răspunde la trei întrebări: cum ajungeți la codul unei etape, cum scrieți cod propriu fără să-l pierdeți și cum vă comparați rezultatul cu soluția.

### Fără Git: citiți, descărcați, comparați

Puteți urma cursul și fără să scrieți nicio comandă Git:

- **Lecțiile** se citesc pe site-ul cursului, https://ieeia-cursuri.github.io/eStudent-Aplicatie-curs/, sau în documentul Word al etapei (pagina **Releases** a repository-ului [ieeia-cursuri/eStudent-Aplicatie-curs](https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs)).
- **Codul unei etape** se descarcă din pagina **Releases** a repository-ului: alegeți etapa (de exemplu `etapa-03`), apoi **Source code (zip)**. În aceeași pagină găsiți și documentul Word al cursului, așa cum era la acea etapă.
- **Diferențele dintre două etape** se văd în browser. De exemplu, tot ce s-a schimbat de la etapa 2 la etapa 3: https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs/compare/etapa-02...etapa-03. Schimbați numerele din adresă pentru alte etape. Pagina arată doar codul: lecțiile nu sunt printre fișierele etapei.
- **Pentru rulare** aveți nevoie de Docker Desktop. Baza de date pornește cu `docker compose up -d db`. Din etapa 13, toată aplicația (baza, serverul și interfața) pornește cu o singură comandă: `docker compose up -d --build --wait`. Până atunci, serverul și interfața se pornesc cu Node.js, cum arată fiecare capitol.

Când vreți să scrieți cod propriu, Git devine util: vă păstrează fiecare variantă și vă arată exact prin ce diferă munca voastră de soluție.

### Patru noțiuni: commit, tag, ramură, HEAD

#### Teorie

- **Commit** – o „fotografie” a tuturor fișierelor proiectului la un moment dat, cu un mesaj care spune ce s-a schimbat. Commit-urile se înșiră unul după altul și formează **istoricul**. Fiecare are un cod unic, de exemplu `b4f9a91`.
- **Tag** (etichetă) – un **semn de carte fix**, pus pe un commit. `etapa-03` arată mereu același commit: codul de la sfârșitul capitolului 3. Tag-urile cursului nu se mută niciodată.
- **Ramură** (*branch*) – un **semn de carte care avansează**. Când faceți un commit pe o ramură, ramura se mută singură pe commit-ul nou. Ramura principală a cursului se numește `main` și conține ultima versiune.
- **HEAD** – înseamnă **„tu ești aici”**: commit-ul ale cărui fișiere le vedeți acum în folder. De obicei, HEAD arată spre o ramură și, prin ea, spre ultimul ei commit.

#### În proiect

Istoricul cursului, simplificat. Fiecare `o` este un commit:

```text
  etapa-00   etapa-01   etapa-02   etapa-03          etapa-14
     |          |          |          |                 |
     o----------o----------o----------o---- ... --------o  <- main  <- HEAD
```

Fiecare tag arată spre commit-ul de la sfârșitul unei etape. `main` arată spre ultimul commit. După `git clone`, HEAD arată spre `main`, deci în folder vedeți ultima versiune a aplicației. (Repository-ul mai are ramura `curs`, cu lecțiile și documentul Word, din care se generează `main` și tag-urile. Pentru lucru nu aveți nevoie de ea.)

#### Rezultat

`git log --oneline --decorate` afișează istoricul, cu tag-urile și ramurile fiecărui commit. De exemplu, primele etape:

```text
82d1a12 (tag: etapa-02) Etapa 2: Structura facultății, din baza de date
6e098d2 (tag: etapa-01) Etapa 1: Primul server și prima pagină
```

### Starea „detached HEAD” și ramura proprie

#### Teorie

`git checkout etapa-02` mută HEAD pe commit-ul etichetat `etapa-02`, iar fișierele din folder devin cele de la sfârșitul etapei 2. Un tag nu avansează, deci HEAD nu mai stă pe o ramură, ci direct pe un commit. Git numește această stare **detached HEAD** („HEAD desprins”):

```text
  etapa-00   etapa-01   etapa-02   etapa-03          etapa-14
     |          |          |          |                 |
     o----------o----------o----------o---- ... --------o  <- main
                           ^
                          HEAD
```

Ca să priviți codul unei etape, starea aceasta e perfectă. Problema apare dacă scrieți cod și faceți commit-uri în ea. Commit-urile noi (`A`, `B`) pornesc din `etapa-02`, dar **nicio ramură nu le ține minte**: doar HEAD arată spre ele.

```text
                       etapa-02
                           |
     o----------o----------o----------o---- ... --------o  <- main
                            \
                             A----B  <- HEAD  (nicio ramură nu le ține minte)
```

După `git switch main`, HEAD pleacă spre `main`, iar `A` și `B` rămân fără niciun nume. Nu le mai vedeți în `git log`, iar Git le șterge singur după o vreme. Git vă avertizează, dar avertismentul se trece ușor cu vederea.

#### În proiect

Soluția este să creați o ramură proprie chiar de la început, într-un singur pas:

```powershell
git switch -c lucrul-meu etapa-02
```

`switch -c` (*create*) creează ramura `lucrul-meu` pe commit-ul `etapa-02` și vă mută pe ea. Fișierele din folder sunt cele de la sfârșitul etapei 2, ca după `checkout`, dar acum lucrați pe o ramură. Fiecare commit nou o face să avanseze:

```text
                       etapa-02
                           |
     o----------o----------o----------o---- ... --------o  <- main
                            \
                             A----B  <- lucrul-meu  <- HEAD
```

> [!TIP]
> **Regula de reținut: tag-ul e pentru privit, ramura e pentru lucrat.**

#### Rezultat

Mesajul afișat de `git checkout etapa-02` (Git 2.51), în care Git însuși recomandă `git switch -c`:

```text
Note: switching to 'etapa-02'.

You are in 'detached HEAD' state. You can look around, make experimental
changes and commit them, and you can discard any commits you make in this
state without impacting any branches by switching back to a branch.

If you want to create a new branch to retain commits you create, you may
do so (now or later) by using -c with the switch command. Example:

  git switch -c <new-branch-name>
...
HEAD is now at 82d1a12 Etapa 2: Structura facultății, din baza de date
```

Avertismentul care apare dacă ați făcut totuși un commit în starea *detached HEAD* și plecați spre `main`:

```text
Warning: you are leaving 1 commit behind, not connected to
any of your branches:

  ba66df3 Incercarea mea

If you want to keep it by creating a new branch, this may be a good time
to do so with:

 git branch <new-branch-name> ba66df3
```

Dacă vedeți acest mesaj, munca nu e încă pierdută: rulați imediat comanda propusă, cu un nume de ramură (`git branch salvare ba66df3`, cu codul din mesajul vostru). Iar cu ramura creată de la început:

```text
PS> git switch -c lucrul-meu etapa-02
Switched to a new branch 'lucrul-meu'
```

### Cum vă salvați munca: trei niveluri

#### Teorie

Munca voastră poate fi salvată în trei locuri, fiecare mai sigur decât cel dinainte:

| Nivel | Ce faceți | Unde ajunge munca | Vă apără de |
|---|---|---|---|
| 1. Fișierul | **Ctrl+S** în VS Code | pe disc | închiderea editorului |
| 2. Istoricul local | `git add` + `git commit` | în istoricul Git din folderul proiectului | o modificare greșită: vă întoarceți la orice commit |
| 3. Copia online | `git push` | pe GitHub, în contul vostru | pierderea sau schimbarea calculatorului |

#### În proiect

**Nivelul 2: commit-ul.** Trei comenzi, pe ramura voastră:

```powershell
git status
git add .
git commit -m "Etapa 3: serviciul studentilor"
```

- `git status` arată ce s-a schimbat de la ultimul commit: fișierele modificate și fișierele noi (*untracked*, pe care Git nu le urmărește încă).
- `git add .` pregătește toate schimbările din folderul curent (punctul) pentru commit.
- `git commit -m "..."` face „fotografia”, cu un mesaj scurt despre ce ați lucrat.

> [!TIP]
> **Faceți commit-uri dese, ca niște puncte de salvare dintr-un joc.** De fiecare dată când ceva merge (o rută răspunde, o pagină se afișează), faceți un commit. Dacă după aceea stricați ceva, vă întoarceți la ultimul punct bun.

**Nivelul 3: copia online.** Repository-ul cursului este complet: toate etapele sunt deja publicate. De aceea, după `git clone` aveți pe calculator **tot cursul**: istoricul, toate etapele și toate tag-urile. Nu mai aveți nevoie de repository-ul cursului ca să lucrați. Pentru o copie de siguranță online, vă faceți **propriul repository** pe GitHub și lucrați în el complet independent. Poate fi **public** sau **privat**; privat înseamnă că rezolvările voastre nu sunt vizibile pentru alții.

1. Pe GitHub (un cont gratuit e suficient): **New repository** (butonul **+** din dreapta sus) → un nume, de exemplu `estudent` → **Public** sau **Private** → **nu** bifați *Add a README*: repository-ul trebuie să fie gol → **Create repository**.
2. În folderul proiectului de pe calculator:

```powershell
git remote set-url origin https://github.com/numele-vostru/estudent.git
git push -u origin --all
git push origin --tags
```

`numele-vostru` este numele contului vostru de GitHub, iar `estudent` numele ales pentru repository.

- `git remote set-url origin ...` schimbă adresa lui `origin` (adresa de la care ați clonat): până acum era repository-ul cursului, de acum este repository-ul vostru.
- `git push -u origin --all` trimite toate ramurile (`main` și ramurile voastre, de exemplu `lucrul-meu`). `-u` (*upstream*) ține minte legătura dintre fiecare ramură și copia ei online; după aceea, un simplu `git push` e suficient.
- `git push origin --tags` trimite tag-urile, adică etapele (`etapa-00` … `etapa-14`). Astfel, și repository-ul vostru online are toate etapele, pentru comparații.

La primul push, Git vă cere să vă autentificați pe GitHub, într-o fereastră a browserului.

**Rutina zilnică**, după ce ați lucrat:

```powershell
git add .
git commit -m "ce am lucrat azi"
git push
```

> [!NOTE]
> **Observație: copia online este doar o copie de siguranță.** Puteți lucra și fără ea: după `git clone`, totul există deja pe calculatorul vostru (etapele, soluțiile, istoricul). Copia online vă apără doar de pierderea sau schimbarea calculatorului.

#### Rezultat

`git status` după ce ați modificat `api/src/app.module.ts` și `shared/src/index.ts` și ați creat folderul `api/src/students/` și fișierul `shared/src/students.ts`:

```text
On branch lucrul-meu
Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
	modified:   api/src/app.module.ts
	modified:   shared/src/index.ts

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	api/src/students/
	shared/src/students.ts

no changes added to commit (use "git add" and/or "git commit -a")
```

Commit-ul:

```text
[lucrul-meu bf18a18] Etapa 3: serviciul studentilor
 5 files changed, 72 insertions(+), 1 deletion(-)
 create mode 100644 api/src/students/students.module.ts
 create mode 100644 api/src/students/students.service.ts
 create mode 100644 shared/src/students.ts
```

La primul `git push -u origin --all`, Git confirmă legătura pentru fiecare ramură:

```text
branch 'lucrul-meu' set up to track 'origin/lucrul-meu'.
branch 'main' set up to track 'origin/main'.
```

Iar `git push origin --tags` trimite cele 15 etape:

```text
 * [new tag]         etapa-00 -> etapa-00
 * [new tag]         etapa-01 -> etapa-01
...
 * [new tag]         etapa-14 -> etapa-14
```

> [!TIP]
> **Dacă profesorul publică o corectură.** Repository-ul vostru nu mai este legat de cel al cursului. Ca să primiți o corectură, adăugați adresa cursului cu numele `curs` și aduceți noutățile:
>
> ```powershell
> git remote add curs https://github.com/ieeia-cursuri/eStudent-Aplicatie-curs.git
> git fetch curs --tags
> ```
>
> Prima comandă se dă o singură dată. Corecturile ajung în `curs/main`: le vedeți cu `git log --oneline main..curs/main`, iar `git switch main`, apoi `git merge curs/main` le aduc în ramura voastră `main`.

### Comparați-vă cu soluția

#### În proiect

Ați pornit de la `etapa-02` și ați scris singuri etapa 3. Soluția este tag-ul `etapa-03`:

```powershell
git diff etapa-03
git diff --stat etapa-03 -- api/src web/src shared
```

- `git diff etapa-03` arată, rând cu rând, prin ce diferă fișierele voastre de soluția etapei 3. Rândurile cu `-` sunt în soluție și lipsesc la voi; rândurile cu `+` sunt la voi și nu sunt în soluție. Ieșirea lungă se parcurge cu săgețile; ieșiți cu tasta `q`.
- La tag-uri sunt doar fișierele aplicației, deci diferențele sunt de cod (plus `README.md`, care descrie etapa). Ca să vă uitați doar la sursele scrise de voi, fără `package-lock.json` și configurări, puneți după `--` folderele care vă interesează. `--stat` afișează doar lista fișierelor și numărul de rânduri diferite.

Ca să vă mutați între versiuni, schimbați ramura:

```powershell
git switch main
git switch lucrul-meu
```

`git switch main` aduce în folder ultima versiune a aplicației, iar `git switch lucrul-meu` vă întoarce la munca voastră. Faceți întâi commit: cu modificări nesalvate în Git, schimbarea ramurii se oprește cu eroarea `Your local changes to the following files would be overwritten by checkout`.

#### Rezultat

`git diff --stat etapa-03 -- api/src web/src shared`, după ce ați scris tipurile comune și serviciul studenților, dar nu și controlerul și pagina:

```text
 api/src/students/students.controller.ts |  27 --------
 web/src/App.tsx                         |  37 ++++++----
 web/src/api.ts                          |   3 +-
 web/src/components/Card.tsx             |  10 +--
 web/src/components/Layout.tsx           |  21 ------
 web/src/index.css                       |  97 --------------------------
 web/src/main.tsx                        |   8 +--
 web/src/pages/HomePage.tsx              |  29 --------
 web/src/pages/NotFoundPage.tsx          |  13 ----
 web/src/pages/StudentsPage.tsx          | 119 --------------------------------
 10 files changed, 29 insertions(+), 335 deletions(-)
```

Fișierele voastre `students.module.ts`, `students.service.ts` și `shared/src/students.ts` nu apar în listă: sunt identice cu soluția. Mai aveți de scris controlerul și interfața.

### Varianta fără linie de comandă

Aceiași pași se pot face și cu butoane:

- **GitHub Desktop** (https://desktop.github.com): *Clone repository*, *Current branch → New branch*, *Commit to lucrul-meu*, apoi *Push origin*. Adresa lui `origin` se schimbă și din *Repository → Repository settings → Remote*, cu adresa repository-ului vostru.
- **Panoul Source Control din VS Code** (iconița cu ramificații din bara din stânga): lista fișierelor modificate, butonul **+** (echivalentul lui `git add`), câmpul pentru mesaj și butonul **Commit**, apoi **Sync Changes** (trimite commit-urile noi în repository-ul vostru, ca `git push`). Pentru o ramură nouă, încă netrimisă, butonul se numește **Publish Branch**. Numele ramurii apare în colțul din stânga jos; un clic pe el vă lasă să creați o ramură sau să schimbați ramura.

> [!NOTE]
> **Observație: unde rulați comenzile git.** Pe Windows, comenzile `git` din această secțiune merg la fel în PowerShell și în **Git Bash**, terminalul instalat odată cu Git (clic dreapta în folder → *Open Git Bash here*). Restul comenzilor din curs sunt scrise pentru PowerShell.

## 0.6 Baza de date eStudent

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
| `baza-si-teste/sql/01_schema.sql` | creează cele 9 tabele, cu constrângerile, indecșii și comentariile |
| `baza-si-teste/sql/02_date.sql` | inserează datele de lucru: 20 de studenți, 6 grupe, 11 discipline, 35 de înscrieri, 65 de note |
| `baza-si-teste/sql/03_utilizator_aplicatie.sql` | creează contul `estudent_app`, cu care se va conecta serverul |

Un fragment din `baza-si-teste/sql/01_schema.sql`:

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

## 0.7 Pornirea bazei de date

### Teorie

**Docker Compose** pornește unul sau mai multe containere descrise într-un fișier, `docker-compose.yml`. Imaginea oficială PostgreSQL are o regulă utilă: la **prima** pornire, când volumul de date este gol, rulează în ordine alfabetică toate scripturile `.sql` din folderul `/docker-entrypoint-initdb.d`. Noi montăm acolo folderul `baza-si-teste/sql/` al proiectului, deci baza se creează și se populează singură.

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
      - estudent-app-date:/var/lib/postgresql               # datele bazei (persista intre reporniri)
      - ./baza-si-teste/sql:/docker-entrypoint-initdb.d:ro  # scripturile rulate la prima pornire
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

## 0.8 Interogarea bazei cu psql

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

## 0.9 Contul aplicației: principiul privilegiului minim

### Teorie

Contul `postgres` poate face orice: poate crea și șterge tabele, poate crea alți utilizatori. Un server web nu are nevoie de atât; are nevoie doar să citească și să modifice date. **Principiul privilegiului minim** spune că fiecare program primește doar drepturile de care are nevoie. Dacă cineva găsește o greșeală în server și o exploatează, paguba rămâne mică.

### În proiect

`baza-si-teste/sql/03_utilizator_aplicatie.sql`:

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

## 0.10 Probleme frecvente

| Mesajul | Cauza | Soluția |
|---|---|---|
| `docker: command not found` / `'docker' is not recognized` | Docker nu este instalat sau fereastra a fost deschisă înainte de instalare | instalați Docker Desktop, deschideți o fereastră nouă |
| `cannot connect to the Docker daemon` / `open //./pipe/dockerDesktopLinuxEngine` | Docker Desktop nu este pornit | porniți Docker Desktop și așteptați „running” |
| `port is already allocated` | portul 5440 este ocupat | `DB_PORT=5441` în `.env` |
| `Conflict. The container name "/estudent-app-db" is already in use` | există deja un container cu acest nume, de la o încercare anterioară | `docker rm -f estudent-app-db`, apoi `docker compose up -d db` |
| tabelele lipsesc sau datele sunt vechi după ce ați schimbat scripturile | scripturile rulează doar la prima pornire | `docker compose down -v` (șterge volumul!), apoi `docker compose up -d db` |

## 0.11 Documentul Word

Lecțiile sunt fișiere Markdown, pe ramura `curs` a repository-ului. Din ele se generează site-ul cursului și documentul Word, cu programul **pandoc**. Documentul de la etapa `etapa-NN` conține capitolele 0..N și se descarcă din pagina **Releases**, de la release-ul etapei. Nu îl modificați de mână: se regenerează la fiecare etapă.

## Rulează și verifică

Din folderul proiectului, cu Docker Desktop pornit:

```powershell
docker compose up -d db
docker compose ps
docker exec -it estudent-app-db psql -U postgres -d estudent -c "SELECT count(*) FROM studenti;"
```

Prima comandă pornește baza (prima dată descarcă imaginea `postgres:18`, aproximativ 150 MB). Verificați:

- `docker compose ps` arată containerul `estudent-app-db` în starea `healthy` (rezultatul din 0.7);
- interogarea răspunde cu 20 (cei 20 de studenți din `baza-si-teste/sql/02_date.sql`, 0.6);
- în psql (`docker exec -it estudent-app-db psql -U postgres -d estudent`), `\dt` afișează cele 9 tabele, iar interogarea grupelor dă tabelul din 0.8;
- contul aplicației nu poate șterge tabele: comanda din 0.9 (`DROP TABLE note;`, cu utilizatorul `estudent_app`) se oprește cu `ERROR:  must be owner of table note`.

## Lucrează singur

1. Scrieți în psql o interogare care afișează studenții grupei 6403 din anul universitar 2025-2026, ordonați după nume.
2. Pregătiți capitolul 1: pornind de la `etapa-00`, creați în folderul proiectului serverul NestJS (`npx @nestjs/cli@12 new api --package-manager npm --skip-git --strict`) și adăugați o rută `GET /api/stare` care răspunde cu un obiect JSON ce conține numele aplicației. Creați apoi interfața cu Vite și legați cele două proiecte într-un monorepo cu *npm workspaces*, după secțiunea 1.9 din capitolul 1. Verificați pornind aplicația (`http://localhost:5173` afișează pagina de start, iar `http://localhost:5173/api/stare` răspunsul serverului, în JSON) și comparați cu soluția: `git diff etapa-00 etapa-01 -- api/src web/src shared`.

## Întrebări de verificare

1. De ce interfața (browserul) nu se conectează direct la baza de date?
2. Ce se întâmplă cu datele dacă rulați `docker compose stop`? Dar `docker compose down -v`?
3. De ce notele sunt legate de `studenti_grupe` și nu direct de `studenti`?
4. Ce rol are contul `estudent_app` și de ce nu folosim `postgres` în aplicație?
5. Ce înseamnă `127.0.0.1:5440:5432` în `docker-compose.yml`?
6. Ce diferență este între tag-ul `etapa-03` și o ramură? De ce lucrați pe ramura `lucrul-meu` și nu direct după `git checkout etapa-03`?

<details>
<summary>Răspunsuri</summary>

1. Pentru securitate și pentru reguli: serverul verifică cine face cererea și ce are voie să facă, apoi trimite bazei doar interogările permise. Dacă browserul ar avea acces direct, oricine ar putea citi sau șterge orice, iar parola bazei ar ajunge la fiecare utilizator.
2. `stop` oprește containerul; datele rămân în volum și reapar la următoarea pornire. `down -v` șterge containerul **și** volumul: datele dispar, iar la următoarea pornire baza se recreează din scripturile `baza-si-teste/sql/`.
3. Pentru că o notă are sens doar într-un context: anul universitar și grupa în care studentul a dat examenul. Același student poate avea înscrieri în mai mulți ani (de exemplu, Moisă Cristina repetă anul III).
4. `estudent_app` poate doar citi și modifica date. Dacă serverul ar fi compromis, atacatorul nu ar putea șterge tabele sau crea utilizatori (principiul privilegiului minim).
5. Portul 5432 din container este publicat pe portul 5440 al calculatorului, doar pe adresa locală 127.0.0.1: baza este accesibilă de pe calculatorul nostru, dar nu și din rețea.
6. Tag-ul este un semn de carte fix: arată mereu commit-ul de la sfârșitul etapei 3. Ramura avansează la fiecare commit. După `git checkout etapa-03` sunteți în starea *detached HEAD*: commit-urile făcute acolo nu sunt ținute minte de nicio ramură și se pot pierde când schimbați ramura. Pe `lucrul-meu`, fiecare commit rămâne în istoric (tag-ul e pentru privit, ramura e pentru lucrat).

</details>
