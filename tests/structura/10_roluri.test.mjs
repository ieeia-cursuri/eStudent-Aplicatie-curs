// Testul de structura al capitolului 10: rolurile, garda rolurilor si @CurrentUser() pe server;
// meniul si paginile in functie de rol in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: @Roles(), RolesGuard, @CurrentUser() si „Situația mea”', () => {
  for (const f of ['role.ts', 'roles.decorator.ts', 'roles.guard.ts', 'roles.guard.spec.ts', 'current-user.decorator.ts']) {
    assert.ok(existsSync(`api/src/auth/${f}`), `lipseste api/src/auth/${f}`);
  }
  assert.match(citeste('api/src/auth/role.ts'), /as const/);
  assert.match(citeste('api/src/auth/roles.guard.ts'), /ForbiddenException/);
  assert.match(citeste('api/src/auth/auth.module.ts'), /useClass: RolesGuard/);
  assert.match(citeste('api/src/auth/current-user.decorator.ts'), /createParamDecorator/);
  assert.match(citeste('api/src/students/students.controller.ts'), /@Roles\('secretariat'\)/);
  assert.match(citeste('api/src/catalog/catalog.controller.ts'), /@Roles\('profesor'\)/);
  assert.match(citeste('api/src/students/my-record.controller.ts'), /@CurrentUser\(\)/);
  assert.ok(existsSync('api/test/roles.e2e-spec.ts'));
});

test('web/: rolurile, meniul si paginile fiecarui rol', () => {
  assert.match(citeste('web/src/roles.ts'), /as const/);
  assert.match(citeste('web/src/roles.ts'), /Record<Role, string>/);
  assert.match(citeste('web/src/components/RequireAuth.tsx'), /roles\?: readonly Role\[\]/);
  assert.match(citeste('web/src/App.tsx'), /path="situatia-mea"/);
  assert.ok(existsSync('web/src/pages/MyRecordPage.tsx'));
  assert.ok(existsSync('web/test/roles.test.tsx'));
});
