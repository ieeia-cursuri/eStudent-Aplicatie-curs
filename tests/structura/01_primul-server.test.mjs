// Testul de structura al capitolului 1: serverul NestJS (api/) si interfata Vite + React (web/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: NestJS 12, fara telemetria si scriptul de publicare ale generatorului', () => {
  const p = JSON.parse(citeste('api/package.json'));
  assert.match(p.dependencies['@nestjs/core'], /^\^?12\./);
  assert.equal(p.dependencies['@nestjs/observe'], undefined, '@nestjs/observe trebuie scos');
  assert.equal(p.devDependencies['@nestjs/mau'], undefined, '@nestjs/mau trebuie scos');
  assert.equal(p.scripts.deploy, undefined);
  assert.ok(p.scripts.test);
  assert.doesNotMatch(citeste('api/src/app.module.ts'), /observe/i);
  assert.doesNotMatch(citeste('api/src/main.ts'), /observe/i);
});

test('api/: modulul si controlerul "stare", prefixul /api', () => {
  for (const f of ['src/status/status.module.ts', 'src/status/status.controller.ts', 'src/configure-app.ts',
                   'test/status.e2e-spec.ts']) {
    assert.ok(existsSync(`api/${f}`), `lipseste api/${f}`);
  }
  assert.match(citeste('api/src/status/status.controller.ts'), /@Controller\('stare'\)/);
  assert.match(citeste('api/src/configure-app.ts'), /setGlobalPrefix\('api'\)/);
  assert.match(citeste('api/src/app.module.ts'), /StatusModule/);
});

test('web/: React 19, Vite 8, TypeScript 7, proxy catre API', () => {
  const p = JSON.parse(citeste('web/package.json'));
  assert.match(p.dependencies.react, /^\^?19\./);
  assert.match(p.devDependencies.vite, /^\^?8\./);
  assert.match(p.devDependencies.typescript, /^[~^]?7\./);
  assert.ok(p.scripts.test);
  assert.match(citeste('web/vite.config.ts'), /'\/api': API/);
  assert.match(citeste('web/index.html'), /<html lang="ro">/);
});

test('web/: componentele Header si Card', () => {
  for (const f of ['src/App.tsx', 'src/components/Header.tsx', 'src/components/Card.tsx', 'test/app.test.tsx']) {
    assert.ok(existsSync(`web/${f}`), `lipseste web/${f}`);
  }
  // antetul este folosit de App (capitolele 1-2) sau de Layout (din capitolul 3)
  const layout = existsSync('web/src/components/Layout.tsx') ? citeste('web/src/components/Layout.tsx') : '';
  assert.match(citeste('web/src/App.tsx') + layout, /<Header /);
});
