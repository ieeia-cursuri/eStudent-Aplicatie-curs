// Testul de structura al capitolului 8: inscrierile intr-o tranzactie, DTO-ul derivat cu PickType;
// fereastra de dialog cu children, lista generica si starea ridicata in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: modulul inscrieri, tranzactia si PickType', () => {
  for (const f of ['enrolments.module.ts', 'enrolments.controller.ts', 'enrolments.service.ts',
                   'enrolments.service.spec.ts', 'dto/student-group.dto.ts', 'dto/enrol-students.dto.ts']) {
    assert.ok(existsSync(`api/src/enrolments/${f}`), `lipseste api/src/enrolments/${f}`);
  }
  assert.match(citeste('api/src/enrolments/enrolments.service.ts'), /\$transaction\(async \(tx\)/);
  assert.match(citeste('api/src/enrolments/dto/enrol-students.dto.ts'), /extends PickType\(StudentGroupDto/);
  assert.match(citeste('api/src/catalog/catalog.service.ts'), /\$transaction/, 'si catalogul salveaza intr-o tranzactie');
  assert.match(citeste('api/src/common/prisma-exception.filter.ts'), /uk_stud_grupe_an/);
  assert.match(citeste('api/src/app.module.ts'), /EnrolmentsModule/);
  assert.ok(existsSync('api/test/enrolments.e2e-spec.ts'));
});

test('web/: pagina Inscrieri, Dialog cu children si CheckList<T>', () => {
  assert.match(citeste('web/src/App.tsx'), /path="inscrieri"/);
  assert.match(citeste('web/src/components/Dialog.tsx'), /children: ReactNode/);
  assert.match(citeste('web/src/components/CheckList.tsx'), /export function CheckList<T>/);
  const d = citeste('web/src/components/EnrolDialog.tsx');
  assert.match(d, /useState<Set<number>>/, 'bifele sunt un Set<number> tinut de parinte');
  assert.match(d, /<Dialog/);
  assert.ok(existsSync('web/test/enrolments-page.test.tsx'));
});
