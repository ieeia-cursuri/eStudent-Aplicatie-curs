// Testul de structura al capitolului 4: ruta GET /api/studenti/:id cu @Param si relatii Prisma;
// pagina /studenti/:id cu useParams, compusa din componente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: fisa studentului, cu @Param, NotFoundException si include', () => {
  const c = citeste('api/src/students/students.controller.ts');
  assert.match(c, /@Get\(':id'\)/);
  assert.match(c, /@Param\('id', ParseIntPipe\)/);
  const s = citeste('api/src/students/students.service.ts');
  assert.match(s, /NotFoundException/);
  assert.match(s, /include:/);
  assert.ok(existsSync('api/src/students/average.ts'), 'media ponderata, functie separata');
  assert.ok(existsSync('api/src/students/average.spec.ts'), 'testul unitar al mediei');
  assert.ok(existsSync('api/test/student-detail.e2e-spec.ts'));
});

test('web/: pagina StudentPage, cu useParams si componente', () => {
  assert.match(citeste('web/src/App.tsx'), /path="studenti\/:id"/);
  assert.match(citeste('web/src/pages/StudentPage.tsx'), /useParams\(\)/);
  for (const f of ['src/components/StudentInfo.tsx', 'src/components/EnrollmentCard.tsx', 'src/format.ts',
                   'test/student-page.test.tsx']) {
    assert.ok(existsSync(`web/${f}`), `lipseste web/${f}`);
  }
  // numele din lista sunt legaturi spre fisa
  assert.match(citeste('web/src/pages/StudentsPage.tsx'), /<Link to=\{`\/studenti\/\$\{s\.pk_student\}`\}>/);
});
