// Testul de structura al capitolului 11: rapoartele cu groupBy si $queryRaw pe server;
// graficele Recharts si useMemo in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: modulul rapoarte, groupBy si $queryRaw cu parametri', () => {
  for (const f of ['reports.module.ts', 'reports.controller.ts', 'reports.service.ts', 'grade-scale.ts', 'grade-scale.spec.ts']) {
    assert.ok(existsSync(`api/src/reports/${f}`), `lipseste api/src/reports/${f}`);
  }
  const s = citeste('api/src/reports/reports.service.ts');
  assert.match(s, /\.groupBy\(/);
  assert.match(s, /\$queryRaw<GroupReport\[\]>`/, '$queryRaw ca template literal etichetat');
  assert.doesNotMatch(s, /\$queryRawUnsafe/, 'fara $queryRawUnsafe');
  assert.match(citeste('api/src/reports/grade-scale.ts'), /\[nota: number, numar: number\]/, 'tuplu cu etichete');
  assert.ok(existsSync('api/test/reports.e2e-spec.ts'));
});

test('web/: pagina Rapoarte cu Recharts, useMemo si satisfies', () => {
  const pkg = JSON.parse(citeste('web/package.json'));
  assert.ok(pkg.dependencies.recharts, 'recharts in dependencies');
  const p = citeste('web/src/pages/ReportsPage.tsx');
  assert.match(p, /from 'recharts'/);
  assert.match(p, /useMemo\(/);
  assert.match(p, /satisfies Record<string, string>/);
  assert.match(citeste('web/src/App.tsx'), /path="rapoarte"/);
  assert.ok(existsSync('web/src/report-summary.ts'));
  assert.ok(existsSync('web/test/reports-page.test.tsx'));
});
