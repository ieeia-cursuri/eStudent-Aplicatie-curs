// Testul de structura al capitolului 6: ruta DELETE, filtrul de exceptii Prisma, Swagger;
// TanStack Query (useQuery, useMutation) si clasa ApiError in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: DELETE, filtrul PrismaExceptionFilter si documentatia Swagger', () => {
  const c = citeste('api/src/students/students.controller.ts');
  assert.match(c, /@Delete\(':id'\)/);
  assert.match(c, /@HttpCode\(204\)/);
  const f = citeste('api/src/common/prisma-exception.filter.ts');
  assert.match(f, /@Catch\(Prisma\.PrismaClientKnownRequestError\)/);
  assert.match(f, /implements ExceptionFilter/);
  const cfg = citeste('api/src/configure-app.ts');
  assert.match(cfg, /useGlobalFilters\(new PrismaExceptionFilter\(\)\)/);
  assert.match(cfg, /SwaggerModule\.setup\('api\/docs'/);
  assert.ok(JSON.parse(citeste('api/package.json')).dependencies['@nestjs/swagger']);
  assert.ok(existsSync('api/test/student-delete.e2e-spec.ts'));
});

test('web/: TanStack Query si ApiError', () => {
  assert.match(JSON.parse(citeste('web/package.json')).dependencies['@tanstack/react-query'], /^\^?5\./);
  assert.match(citeste('web/src/main.tsx'), /<QueryClientProvider client=\{queryClient\}>/);
  assert.match(citeste('web/src/api.ts'), /export class ApiError extends Error/);
  assert.match(citeste('web/src/pages/StudentsPage.tsx'), /useQuery\(/);
  const p = citeste('web/src/pages/StudentPage.tsx');
  assert.match(p, /useMutation\(/);
  assert.match(p, /invalidateQueries/);
  assert.ok(existsSync('web/test/render.tsx'));
  assert.ok(existsSync('web/test/student-delete.test.tsx'));
});
