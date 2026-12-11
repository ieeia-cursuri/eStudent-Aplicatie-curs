// Testul de structura al capitolului 9: tabela utilizatorilor, garda globala cu JWT si @Public();
// contextul autentificarii, rutele protejate si pagina de autentificare in interfata.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('sql/: tabela utilizatori, cu parole bcrypt', () => {
  const sql = citeste('sql/04_utilizatori.sql');
  assert.match(sql, /CREATE TABLE utilizatori/);
  assert.match(sql, /\$2b\$10\$/, 'parolele sunt hash-uri bcrypt');
  assert.match(sql, /GRANT SELECT ON utilizatori TO estudent_app/);
  assert.ok(existsSync('tests/db/01_utilizatori.sql'));
});

test('api/: modulul auth, garda globala si @Public()', () => {
  for (const f of ['auth.module.ts', 'auth.controller.ts', 'auth.service.ts', 'auth.service.spec.ts',
                   'auth.guard.ts', 'public.decorator.ts', 'auth-user.ts', 'dto/sign-in.dto.ts']) {
    assert.ok(existsSync(`api/src/auth/${f}`), `lipseste api/src/auth/${f}`);
  }
  assert.match(citeste('api/src/auth/auth.guard.ts'), /implements CanActivate/);
  assert.match(citeste('api/src/auth/auth.module.ts'), /provide: APP_GUARD/);
  assert.match(citeste('api/src/auth/auth.service.ts'), /DUMMY_HASH/, 'parola se compara si pentru un utilizator necunoscut');
  assert.match(citeste('api/src/status/status.controller.ts'), /@Public\(\)/);
  assert.match(citeste('api/.env.example'), /JWT_SECRET=/);
  const pkg = JSON.parse(citeste('api/package.json'));
  assert.ok(pkg.dependencies['@nestjs/jwt'] && pkg.dependencies.bcryptjs);
  assert.ok(existsSync('api/test/auth.e2e-spec.ts'));
});

test('web/: contextul, rutele protejate si pagina de autentificare', () => {
  assert.match(citeste('web/src/auth-context.ts'), /createContext/);
  assert.match(citeste('web/src/components/AuthProvider.tsx'), /<AuthContext/);
  assert.match(citeste('web/src/session.ts'), /localStorage/);
  assert.match(citeste('web/src/components/RequireAuth.tsx'), /<Navigate to="\/login"/);
  const app = citeste('web/src/App.tsx');
  assert.match(app, /path="login"/);
  assert.match(app, /<Route element={<RequireAuth \/>}>/);
  assert.match(citeste('web/src/api.ts'), /Bearer/);
  assert.ok(existsSync('web/test/auth.test.tsx'));
});
