// Testul de structura al capitolului 14: middleware-ul cu antetele de securitate, limitarea
// autentificarilor (@nestjs/throttler) si testele end-to-end cu Playwright (e2e/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: middleware-ul de securitate si limitarea autentificarilor', () => {
  const mw = citeste('api/src/common/security-headers.middleware.ts');
  assert.match(mw, /implements NestMiddleware/);
  assert.match(mw, /X-Content-Type-Options/);
  assert.match(citeste('api/src/app.module.ts'), /consumer\.apply\(SecurityHeadersMiddleware\)\.forRoutes\(/);
  const pkg = JSON.parse(citeste('api/package.json'));
  assert.ok(pkg.dependencies['@nestjs/throttler'], '@nestjs/throttler in dependencies');
  assert.match(citeste('api/src/auth/sign-in-throttler.guard.ts'), /extends ThrottlerGuard/);
  assert.match(citeste('api/src/auth/auth.module.ts'), /ThrottlerModule\.forRoot\(\{\s+throttlers: \[\{ ttl: 60_000, limit: 5 \}\]/);
  assert.match(citeste('api/src/auth/auth.controller.ts'), /@UseGuards\(SignInThrottlerGuard\)/);
  assert.match(citeste('api/src/main.ts'), /app\.set\('trust proxy'/);
  assert.ok(existsSync('api/test/security.e2e-spec.ts'));
});

test('e2e/: Playwright, aplicatia din Docker, sesiunile salvate, accesibilitatea', () => {
  const pkg = JSON.parse(citeste('e2e/package.json'));
  assert.ok(pkg.devDependencies['@playwright/test'], '@playwright/test');
  assert.ok(pkg.devDependencies['@axe-core/playwright'], '@axe-core/playwright');
  assert.equal(pkg.scripts.test, 'playwright test');
  const config = citeste('e2e/playwright.config.ts');
  assert.match(config, /globalSetup: '\.\/global-setup\.ts'/);
  assert.match(config, /dependencies: \['setup'\]/);
  assert.match(citeste('e2e/docker-compose.e2e.yml'), /tmpfs:/, 'baza de test in memorie');
  for (const f of ['autentificare.setup.ts', 'autentificare.spec.ts', 'scenariu.spec.ts', 'accesibilitate.spec.ts']) {
    assert.ok(existsSync(`e2e/tests/${f}`), `lipseste e2e/tests/${f}`);
  }
  assert.match(citeste('e2e/tests/autentificare.setup.ts'), /storageState\(\{ path:/);
  assert.match(citeste('e2e/.gitignore'), /^\.auth\/$/m, 'sesiunile salvate nu intra in Git');
});

test('web/: campurile obligatorii accesibile', () => {
  const form = citeste('web/src/components/StudentForm.tsx');
  assert.match(form, /<span aria-hidden="true">\*<\/span>/);
  assert.match(form, /name="nume_student"[^>]* required/);
});
