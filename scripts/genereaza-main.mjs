// =====================================================================
// Genereaza ramura main (si tag-urile etapa-NN) din ramura de lucru curs.
//
// Pe curs sunt si fisierele cursului (lectiile, documentul Word, scripturile, PLAN.md).
// main contine doar aplicatia: pentru fiecare commit de pe curs (in ordine, pe prima linie
// a istoricului) se construieste un commit "curat", fara caile de lucru de mai jos, cu
// README.md luat din scripts/main/README.md (README-ul pentru studenti), cu parintele =
// commit-ul curat anterior, acelasi mesaj, acelasi autor si aceleasi date.
// Un commit de pe curs care nu schimba nimic din aplicatie (de exemplu doar lectiile)
// nu produce un commit nou pe main.
// Commit-urile "Etapa N: ..." primesc tag-ul adnotat etapa-NN (mesajul = titlul commit-ului,
// autorul si data tag-ului = cele ale commit-ului de pe curs).
//
// Rezultatul este determinist: rulat de doua ori, pe acelasi curs, da aceleasi commit-uri
// si aceleasi tag-uri (acelasi hash). O corectura se face pe curs, apoi se ruleaza din nou.
//
// Utilizare (din radacina proiectului):
//   node scripts/genereaza-main.mjs                 curs -> main si tag-urile etapa-NN
//   node scripts/genereaza-main.mjs --verifica      doar afiseaza ce ar genera (nu muta nimic)
// Optiuni: --din <ramura> (implicit curs), --in <ramura> (implicit main), --fara-taguri.
// Ramura main nu trebuie sa fie scoasa (checkout) in vreun folder: scriptul refuza.
// Dupa generare, publicarea (push fortat) se face separat, cu aprobarea titularului.
// =====================================================================
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { join } from 'node:path';

// ce exista doar pe curs (cursul, nu aplicatia)
const WORK_PATHS = [
  'docs', 'word', 'model', 'scripts', 'mkdocs.yml', 'PLAN.md', 'CLAUDE.md', 'README.md',
  '.github/workflows/site.yml',
];
// README-ul pentru studenti, pus ca README.md pe main
const STUDENT_README = 'scripts/main/README.md';

const args = process.argv.slice(2);
const option = (name, implicit) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : implicit;
};
const FROM = option('--din', 'curs');
const TO = option('--in', 'main');
const DRY_RUN = args.includes('--verifica');
const NO_TAGS = args.includes('--fara-taguri');

const gitDir = execFileSync('git', ['rev-parse', '--absolute-git-dir'], { encoding: 'utf8' }).trim();
const INDEX = join(gitDir, 'genereaza-main.index'); // index temporar, nu atinge folderul de lucru

// ruleaza git si intoarce iesirea, fara spatiile de la final
function git(argv, { input, env } = {}) {
  return execFileSync('git', argv, {
    encoding: 'utf8',
    input,
    env: { ...process.env, ...env },
    maxBuffer: 1 << 28,
  }).replace(/\s+$/, '');
}

// un commit: antetele (autor, committer) si mesajul, exact cum sunt scrise in Git
function readCommit(sha) {
  const raw = execFileSync('git', ['cat-file', 'commit', sha], { encoding: 'utf8' });
  const split = raw.indexOf('\n\n');
  const headers = raw.slice(0, split).split('\n');
  const message = raw.slice(split + 2);
  const person = (kind) => {
    const line = headers.find((h) => h.startsWith(kind + ' '));
    const m = /^\S+ (.*) <(.*)> (\d+) ([+-]\d{4})$/.exec(line);
    return { name: m[1], email: m[2], date: `@${m[3]} ${m[4]}`, raw: `${m[1]} <${m[2]}> ${m[3]} ${m[4]}` };
  };
  return { author: person('author'), committer: person('committer'), message };
}

// arborele curat al unui commit de pe curs (fara caile de lucru, cu README-ul pentru studenti)
function cleanTree(sha) {
  const env = { GIT_INDEX_FILE: INDEX };
  git(['read-tree', sha], { env });
  // -f: indexul temporar difera de folderul de lucru si de HEAD; --cached nu atinge fisierele din folder
  git(['rm', '-r', '--cached', '-f', '-q', '--ignore-unmatch', '--', ...WORK_PATHS], { env });
  let readme = '';
  try {
    readme = git(['rev-parse', '--verify', '-q', `${sha}:${STUDENT_README}`]);
  } catch {
    throw new Error(`Commit-ul ${sha.slice(0, 7)} nu are ${STUDENT_README} (README-ul pentru studenti).`);
  }
  git(['update-index', '--add', '--cacheinfo', `100644,${readme},README.md`], { env });
  return git(['write-tree'], { env });
}

// main nu trebuie sa fie scoasa intr-un folder de lucru (s-ar desincroniza)
if (!DRY_RUN) {
  const worktrees = git(['worktree', 'list', '--porcelain']);
  if (worktrees.split('\n').includes(`branch refs/heads/${TO}`)) {
    console.error(`Ramura ${TO} este scoasa intr-un folder (git worktree list). Treceti pe ${FROM}: git switch ${FROM}`);
    process.exit(1);
  }
}

const commits = git(['rev-list', '--reverse', '--first-parent', FROM]).split('\n');
let parent = null;
let parentTree = null;
const tags = [];
try {
  for (const sha of commits) {
    const tree = cleanTree(sha);
    const info = readCommit(sha);
    const subject = info.message.split('\n')[0];
    if (tree !== parentTree) {
      parent = git(['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-F', '-'], {
        input: info.message,
        env: {
          GIT_AUTHOR_NAME: info.author.name,
          GIT_AUTHOR_EMAIL: info.author.email,
          GIT_AUTHOR_DATE: info.author.date,
          GIT_COMMITTER_NAME: info.committer.name,
          GIT_COMMITTER_EMAIL: info.committer.email,
          GIT_COMMITTER_DATE: info.committer.date,
        },
      });
      parentTree = tree;
    }
    const stage = /^Etapa (\d+):/.exec(subject);
    console.log(`${sha.slice(0, 7)} -> ${parent.slice(0, 7)}  ${subject}`);
    if (stage && !NO_TAGS) {
      const name = `etapa-${stage[1].padStart(2, '0')}`;
      // tag adnotat, scris direct (git mktag): acelasi continut => acelasi hash
      const tag = git(['mktag'], {
        input: `object ${parent}\ntype commit\ntag ${name}\ntagger ${info.committer.raw}\n\n${subject}\n`,
      });
      tags.push({ name, tag, commit: parent });
    }
  }
} finally {
  rmSync(INDEX, { force: true });
}

if (DRY_RUN) {
  console.log(`\n--verifica: ${TO} ar fi ${parent.slice(0, 7)}; ${tags.length} tag-uri. Nu s-a mutat nimic.`);
} else {
  git(['update-ref', `refs/heads/${TO}`, parent]);
  for (const t of tags) git(['update-ref', `refs/tags/${t.name}`, t.tag]);
  console.log(`\n${TO} = ${parent.slice(0, 7)}; tag-uri actualizate: ${tags.map((t) => t.name).join(', ') || 'niciunul'}.`);
}
