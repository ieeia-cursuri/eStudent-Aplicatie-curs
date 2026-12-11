// Testul de structura al capitolului 12: interceptoarele (FileInterceptor si unul propriu),
// StreamableFile pe server; <input type="file">, FormData, Blob si useRef in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: exportul cu StreamableFile, importul cu FileInterceptor, interceptorul propriu', () => {
  for (const f of ['common/csv.ts', 'common/csv.spec.ts', 'common/logging.interceptor.ts', 'students/student-import.ts']) {
    assert.ok(existsSync(`api/src/${f}`), `lipseste api/src/${f}`);
  }
  const catalog = citeste('api/src/catalog/catalog.controller.ts');
  assert.match(catalog, /@Get\('catalog\/export'\)/);
  assert.match(catalog, /new StreamableFile\(/);
  assert.match(catalog, /attachment; filename=/);
  const students = citeste('api/src/students/students.controller.ts');
  assert.match(students, /@UseInterceptors\(FileInterceptor\('fisier'/);
  assert.match(students, /@UploadedFile\(\)/);
  assert.match(students, /fileSize:/, 'limita de marime a fisierului');
  assert.match(citeste('api/src/common/logging.interceptor.ts'), /implements NestInterceptor/);
  assert.match(citeste('api/src/main.ts'), /useGlobalInterceptors\(new LoggingInterceptor\(\)\)/);
  assert.ok(existsSync('api/test/import-export.e2e-spec.ts'));
});

test('web/: pagina de import cu FormData si useRef; descarcarea cu Blob', () => {
  const p = citeste('web/src/pages/ImportPage.tsx');
  assert.match(p, /type="file"/);
  assert.match(p, /useRef<HTMLInputElement>/);
  const api = citeste('web/src/api.ts');
  assert.match(api, /new FormData\(\)/);
  assert.match(api, /\.blob\(\)/);
  assert.match(citeste('web/src/save-file.ts'), /URL\.createObjectURL/);
  assert.match(citeste('web/src/App.tsx'), /path="studenti\/import"/);
  assert.ok(existsSync('web/test/import-export.test.tsx'));
  assert.ok(existsSync('docs/exemple/studenti-noi.csv'), 'fisierul exemplu pentru import');
});
