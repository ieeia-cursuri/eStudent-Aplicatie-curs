// Testul de structura al capitolului 5: DTO-uri cu class-validator, ValidationPipe global,
// rutele POST si PATCH; formularul controlat si useNavigate in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: DTO-uri, ValidationPipe si rutele POST/PATCH', () => {
  const p = JSON.parse(citeste('api/package.json'));
  for (const d of ['class-validator', 'class-transformer']) {
    assert.ok(p.dependencies[d], `lipseste dependenta ${d}`);
  }
  // PartialType: din @nestjs/mapped-types (capitolul 5) sau din @nestjs/swagger (din capitolul 6)
  assert.ok(p.dependencies['@nestjs/mapped-types'] || p.dependencies['@nestjs/swagger']);
  const dto = citeste('api/src/students/dto/create-student.dto.ts');
  assert.match(dto, /export class CreateStudentDto/);
  assert.match(dto, /@IsNotEmpty\(/);
  assert.match(citeste('api/src/students/dto/update-student.dto.ts'), /PartialType\(CreateStudentDto\)/);
  assert.match(citeste('api/src/configure-app.ts'), /new ValidationPipe\(/);
  const c = citeste('api/src/students/students.controller.ts');
  assert.match(c, /@Post\(\)/);
  assert.match(c, /@Patch\(':id'\)/);
  assert.match(c, /@Body\(\)/);
  assert.ok(existsSync('api/test/student-forms.e2e-spec.ts'));
});

test('web/: formularul controlat, cu useNavigate', () => {
  const a = citeste('web/src/App.tsx');
  assert.match(a, /path="studenti\/nou"/);
  assert.match(a, /path="studenti\/:id\/modifica"/);
  const f = citeste('web/src/pages/StudentFormPage.tsx');
  assert.match(f, /useNavigate\(\)/);
  // campurile: in pagina (capitolul 5) sau in componenta StudentForm (din capitolul 6)
  const form = existsSync('web/src/components/StudentForm.tsx') ? citeste('web/src/components/StudentForm.tsx') : f;
  assert.match(form, /value=\{values\./, 'campurile sunt controlate de stare');
  assert.match(form, /onChange=\{onChange\}/);
  assert.match(citeste('web/src/api.ts'), /export async function sendJson/);
  assert.ok(existsSync('web/test/student-form.test.tsx'));
});
