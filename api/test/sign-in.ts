import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';

// Parola conturilor de laborator (sql/04_utilizatori.sql)
export const LAB_PASSWORD = 'estudent2026';

// Se autentifica si intoarce un "agent" Supertest care trimite tokenul la fiecare cerere
// (antetul Authorization), ca un browser in care utilizatorul este autentificat.
export async function signedIn(app: INestApplication<App>, username = 'secretariat') {
  const r = await request(app.getHttpServer())
    .post('/api/autentificare')
    .send({ nume_utilizator: username, parola: LAB_PASSWORD })
    .expect(200);
  return request.agent(app.getHttpServer()).set('Authorization', `Bearer ${r.body.token}`);
}
