// Testul de structura al capitolului 7: modulul catalogului cu regulile in serviciu,
// testul unitar cu mock; listele dependente si tabelul editabil in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: modulul catalog, functia pura si testul unitar cu mock', () => {
  for (const f of ['catalog.module.ts', 'catalog.controller.ts', 'catalog.service.ts', 'grade-changes.ts',
                   'grade-changes.spec.ts', 'catalog.service.spec.ts', 'dto/save-grades.dto.ts']) {
    assert.ok(existsSync(`api/src/catalog/${f}`), `lipseste api/src/catalog/${f}`);
  }
  const spec = citeste('api/src/catalog/catalog.service.spec.ts');
  assert.match(spec, /Test\.createTestingModule/);
  assert.match(spec, /provide: PrismaService, useValue:/, 'PrismaService este inlocuit de un mock');
  assert.match(citeste('api/src/catalog/grade-changes.ts'), /Map<number, number \| null>/);
  assert.match(citeste('api/src/catalog/dto/save-grades.dto.ts'), /@ValidateNested\(\{ each: true \}\)/);
  assert.match(citeste('api/src/app.module.ts'), /CatalogModule/);
  assert.ok(existsSync('api/test/catalog.e2e-spec.ts'));
});

test('web/: pagina Catalog, listele dependente si tabelul editabil', () => {
  assert.match(citeste('web/src/App.tsx'), /path="catalog"/);
  const p = citeste('web/src/pages/CatalogPage.tsx');
  assert.match(p, /enabled: group !== null/, 'disciplinele se cer doar dupa alegerea grupei');
  assert.match(citeste('web/src/components/CatalogEditor.tsx'), /useState<Map<number, string>>/);
  assert.ok(existsSync('web/src/components/GradesTable.tsx'));
  assert.ok(existsSync('web/test/grades-table.test.tsx'), 'testul componentei izolate');
  assert.ok(existsSync('web/test/catalog-page.test.tsx'));
});
