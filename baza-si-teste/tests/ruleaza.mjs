// =====================================================================
// Capitolul 14: ruleaza testele aplicatiei (Windows, Linux, macOS, GitHub Actions).
//   1. porneste o baza de test separata (containerul estudent-app-test), creata din baza-si-teste/sql/
//      exact ca baza de lucru, dar tinuta in memorie: baza voastra de lucru nu se atinge;
//   2. instaleaza pachetele (o data, din radacina), daca lipsesc;
//   3. "npm test" in api/ (teste unitare + teste de API) si in web/ (teste de componente);
//   4. opreste si sterge baza de test;
//   5. cu --e2e: testele end-to-end din baza-si-teste/e2e/ (Playwright, toata aplicatia din Docker).
// Utilizare (din radacina proiectului):  node baza-si-teste/tests/ruleaza.mjs [--e2e]
// Necesita: Node.js 24 si Docker pornit.
// =====================================================================
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(join(dirname(fileURLToPath(import.meta.url)), '..', '..'));

const E2E = process.argv.includes('--e2e');
const PORT = process.env.TEST_DB_PORT ?? '55440';
const COMPOSE = ['compose', '-f', 'baza-si-teste/tests/docker-compose.test.yml'];

// variabilele de mediu ale testelor (doar valori de test)
const MEDIU_TESTE = {
  ...process.env,
  DATABASE_URL: `postgresql://estudent_app:estudent_app_parola@127.0.0.1:${PORT}/estudent`,
  JWT_SECRET: 'secret-doar-pentru-teste-nu-pentru-productie',
  BREVO_API_KEY: '', // testele nu trimit niciodata mailuri reale
};

let esecuri = 0;

// ruleaza o comanda si intoarce iesirea ei (pe Windows, npm este npm.cmd: shell)
function ruleaza(comanda, argumente, optiuni = {}) {
  const r = spawnSync(comanda, argumente, {
    encoding: 'utf8',
    shell: process.platform === 'win32' && comanda === 'npm',
    ...optiuni,
  });
  return { ok: r.status === 0, iesire: (r.stdout ?? '') + (r.stderr ?? '') };
}

// [OK] sau [ESEC]; la esec, toata iesirea comenzii; la succes, doar liniile cu numarul de teste
function rezultat(nume, r) {
  console.log(`  [${r.ok ? 'OK' : 'ESEC'}]${r.ok ? '  ' : ''} ${nume}`);
  const linii = r.iesire.replace(/\x1b\[[0-9;]*m/g, '').split('\n');
  if (!r.ok) {
    esecuri++;
    console.log(linii.map((l) => '         ' + l).join('\n'));
  } else {
    linii.filter((l) => /^\s*(Test Files|Tests|\d+ passed|\d+ failed)/.test(l)).forEach((l) => console.log('         ' + l.trim()));
  }
}

console.log('Pornesc baza de test (estudent-app-test, creata din baza-si-teste/sql/)...');
const pornire = ruleaza('docker', [...COMPOSE, 'up', '-d', '--wait'], { env: { ...process.env, TEST_DB_PORT: PORT } });
if (!pornire.ok) {
  console.log('Nu pot porni baza de test. Este pornit Docker? Este liber portul ' + PORT + '?');
  console.log(pornire.iesire);
  process.exit(1);
}

try {
  if (process.env.CI || !existsSync('node_modules')) rezultat('npm ci', ruleaza('npm', ['ci', '--no-audit', '--no-fund']));
  for (const app of ['api', 'web']) {
    console.log(`Aplicatia ${app}/:`);
    rezultat('npm test', ruleaza('npm', ['test', '-w', app], { env: MEDIU_TESTE }));
  }
} finally {
  ruleaza('docker', [...COMPOSE, 'down']);
}

// Testele end-to-end construiesc imaginile Docker si pornesc toata aplicatia (cateva minute): doar la cerere.
console.log('Testele end-to-end (baza-si-teste/e2e/):');
if (!E2E) {
  console.log('  [--]   nerulate (node baza-si-teste/tests/ruleaza.mjs --e2e)');
} else {
  if (process.env.CI || !existsSync('baza-si-teste/e2e/node_modules')) rezultat('npm ci', ruleaza('npm', ['ci', '--no-audit', '--no-fund'], { cwd: 'baza-si-teste/e2e' }));
  rezultat('npm test', ruleaza('npm', ['test', '--', '--reporter=line'], { cwd: 'baza-si-teste/e2e' }));
}

console.log(esecuri === 0 ? 'TOATE TESTELE AU TRECUT.' : `${esecuri} comenzi de test au esuat.`);
process.exit(esecuri === 0 ? 0 : 1);
