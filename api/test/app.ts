import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

// Parola conturilor de laborator (baza-si-teste/sql/04_utilizatori.sql)
export const LAB_PASSWORD = 'estudent2026';

// Porneste toata aplicatia pentru teste, cu aceleasi setari ca serverul real (configureApp),
// dar fara sa asculte pe un port: Supertest trimite cererile direct serverului HTTP din memorie.
// change: o functie care poate inlocui un provider inainte de pornire (de exemplu, serviciul de mail).
export async function startApp(
  change?: (builder: ReturnType<typeof Test.createTestingModule>) => void,
): Promise<INestApplication<App>> {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  change?.(builder);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

// Se autentifica si intoarce tokenul contului dat
export async function tokenFor(app: INestApplication<App>, username: string): Promise<string> {
  const r = await request(app.getHttpServer())
    .post('/api/autentificare')
    .send({ nume_utilizator: username, parola: LAB_PASSWORD })
    .expect(200);
  return r.body.token;
}
