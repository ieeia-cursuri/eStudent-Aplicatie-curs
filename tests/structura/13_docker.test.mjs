// Testul de structura al capitolului 13: configurarea verificata (ConfigModule), starea bazei,
// imaginile Docker ale serverului si interfetei, variabilele de mediu Vite.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const citeste = (f) => readFileSync(f, 'utf8');

test('api/: ConfigModule cu validare, ConfigService in loc de process.env, /api/stare/baza', () => {
  const pkg = JSON.parse(citeste('api/package.json'));
  assert.ok(pkg.dependencies['@nestjs/config'], '@nestjs/config in dependencies');
  assert.match(citeste('api/src/app.module.ts'), /ConfigModule\.forRoot\(\{ isGlobal: true, validate: validateEnvironment \}\)/);
  const env = citeste('api/src/config/environment.ts');
  assert.match(env, /export interface AppConfig \{\s+readonly DATABASE_URL: string;/);
  assert.ok(existsSync('api/src/config/environment.spec.ts'));
  for (const f of ['src/prisma/prisma.service.ts', 'src/auth/auth.module.ts', 'src/main.ts']) {
    assert.doesNotMatch(citeste(`api/${f}`), /process\.env(\.[A-Z]|\[)/, `${f} citeste configurarea din ConfigService`);
  }
  assert.match(citeste('api/src/main.ts'), /enableShutdownHooks\(\)/);
  assert.match(citeste('api/src/status/status.controller.ts'), /@Get\('baza'\)[\s\S]*ServiceUnavailableException/);
});

test('Docker: imaginile api si web, nginx, serviciile din docker-compose.yml', () => {
  const api = citeste('api/Dockerfile');
  assert.match(api, /FROM node:24-alpine AS build/);
  assert.match(api, /npm ci --omit=dev/);
  assert.match(api, /USER node/);
  assert.match(citeste('api/.dockerignore'), /^\.env$/m, '.env nu intra in imagine');
  const web = citeste('web/Dockerfile');
  assert.match(web, /FROM nginx:1\.30-alpine/);
  assert.match(web, /COPY --from=build \/app\/dist/);
  const nginx = citeste('web/nginx.conf');
  assert.match(nginx, /try_files \$uri \$uri\/ \/index\.html;/);
  assert.match(nginx, /proxy_pass http:\/\/api:3000;/);
  const compose = citeste('docker-compose.yml');
  for (const s of ['container_name: estudent-app-api', 'container_name: estudent-app-web', '/api/stare/baza', 'condition: service_healthy']) {
    assert.ok(compose.includes(s), `docker-compose.yml: ${s}`);
  }
  assert.match(compose, /"127\.0\.0\.1:\$\{WEB_PORT:-8088\}:80"/);
});

test('web/: variabilele de mediu Vite, cu tipuri', () => {
  assert.match(citeste('web/.env.development'), /^VITE_MEDIU=/m);
  assert.match(citeste('web/src/vite-env.d.ts'), /interface ImportMetaEnv \{[\s\S]*readonly VITE_MEDIU\?: string/);
  assert.match(citeste('web/src/components/Header.tsx'), /import\.meta\.env\.VITE_MEDIU/);
  assert.ok(existsSync('web/test/header.test.tsx'));
});
