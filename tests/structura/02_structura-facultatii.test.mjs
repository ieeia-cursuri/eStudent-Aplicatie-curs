// Testul de structura al capitolului 2: Prisma, serviciul si controlerul structurii facultatii,
// componenta React care citeste datele de la server.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: Prisma 7 cu adaptorul PostgreSQL', () => {
  const p = JSON.parse(citeste('api/package.json'));
  assert.match(p.dependencies['@prisma/client'], /^\^?7\./);
  assert.match(p.dependencies['@prisma/adapter-pg'], /^\^?7\./);
  assert.match(p.devDependencies.prisma, /^\^?7\./);
  assert.ok(existsSync('api/prisma/schema.prisma'));
  assert.ok(existsSync('api/.env.example'), 'modelul fisierului .env');
});

test('api/: schema Prisma are cele 9 tabele, cu numele din baza de date', () => {
  const s = citeste('api/prisma/schema.prisma');
  for (const t of ['ani_universitari', 'ani_studiu', 'domenii', 'specializari', 'grupe', 'studenti',
                   'studenti_grupe', 'discipline', 'note']) {
    assert.match(s, new RegExp(`^model ${t} \\{`, 'm'), `lipseste modelul ${t}`);
  }
});

test('api/: PrismaService global si modulul structurii facultatii', () => {
  for (const f of ['src/prisma/prisma.service.ts', 'src/prisma/prisma.module.ts', 'src/faculty/faculty.service.ts',
                   'src/faculty/faculty.controller.ts', 'src/faculty/faculty.module.ts', 'test/faculty.e2e-spec.ts']) {
    assert.ok(existsSync(`api/${f}`), `lipseste api/${f}`);
  }
  assert.match(citeste('api/src/prisma/prisma.module.ts'), /@Global\(\)/);
  // serviciul primeste PrismaService prin constructor (injectarea dependentelor)
  assert.match(citeste('api/src/faculty/faculty.service.ts'), /constructor\(private readonly prisma: PrismaService\)/);
});

test('web/: componenta FacultyStructure foloseste useState si useEffect', () => {
  const c = citeste('web/src/components/FacultyStructure.tsx');
  assert.match(c, /useState/);
  assert.match(c, /useEffect/);
  assert.match(c, /key=\{/);
  assert.ok(existsSync('web/src/api.ts'));
});
