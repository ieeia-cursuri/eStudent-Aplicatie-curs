// Testul de structura al etapei 0: repository-ul are fisierele de baza,
// iar baza de date se creeaza din scripturile sql/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

test('fisierele de baza ale repository-ului', () => {
  for (const f of ['README.md', 'PLAN.md', 'CLAUDE.md', '.gitignore', '.gitattributes', 'docker-compose.yml',
                   '.env.example', 'docs/00-introducere.md', 'tests/ruleaza.mjs', 'scripts/genereaza-word.ps1',
                   '.github/workflows/teste.yml']) {
    assert.ok(existsSync(f), `lipseste ${f}`);
  }
});

test('scripturile bazei de date, in ordine', () => {
  for (const f of ['01_schema', '02_date', '03_utilizator_aplicatie']) {
    assert.ok(existsSync(`sql/${f}.sql`), `lipseste sql/${f}.sql`);
  }
});

test('docker-compose.yml: PostgreSQL 18, initializat din sql/, container si port propriu', () => {
  const c = readFileSync('docker-compose.yml', 'utf8');
  assert.match(c, /image:\s*postgres:18/);
  assert.match(c, /\.\/sql:\/docker-entrypoint-initdb\.d/);
  assert.match(c, /container_name:\s*estudent-app-db/);
  assert.match(c, /127\.0\.0\.1:\$\{DB_PORT:-5440\}:5432/);
});

test('.gitignore exclude node_modules, dist si .env', () => {
  const g = readFileSync('.gitignore', 'utf8').split(/\r?\n/).map((l) => l.trim());
  for (const x of ['node_modules/', 'dist/', '.env']) {
    assert.ok(g.includes(x), `.gitignore trebuie sa contina ${x}`);
  }
});
