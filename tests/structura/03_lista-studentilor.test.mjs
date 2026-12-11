// Testul de structura al capitolului 3: ruta GET /api/studenti cu parametri de interogare
// si pipe-uri; React Router in interfata (rute, Layout cu Outlet, NavLink, useSearchParams).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: modulul studentilor, cu @Query si pipe-uri', () => {
  for (const f of ['src/students/students.module.ts', 'src/students/students.controller.ts',
                   'src/students/students.service.ts', 'test/students.e2e-spec.ts']) {
    assert.ok(existsSync(`api/${f}`), `lipseste api/${f}`);
  }
  const c = citeste('api/src/students/students.controller.ts');
  assert.match(c, /@Controller\('studenti'\)/);
  assert.match(c, /@Query\(/);
  assert.match(c, /ParseIntPipe/);
  assert.match(c, /DefaultValuePipe/);
  assert.match(citeste('api/src/app.module.ts'), /StudentsModule/);
});

test('web/: React Router 8, cu Layout, Outlet, NavLink si useSearchParams', () => {
  const p = JSON.parse(citeste('web/package.json'));
  assert.match(p.dependencies['react-router'], /^\^?8\./);
  assert.match(citeste('web/src/main.tsx'), /<BrowserRouter>/);
  assert.match(citeste('web/src/App.tsx'), /<Routes>/);
  const layout = citeste('web/src/components/Layout.tsx');
  assert.match(layout, /<Outlet \/>/);
  assert.match(layout, /<NavLink/);
  assert.match(citeste('web/src/pages/StudentsPage.tsx'), /useSearchParams\(\)/);
  assert.ok(existsSync('web/src/pages/HomePage.tsx'));
  assert.ok(existsSync('web/src/pages/NotFoundPage.tsx'));
});
