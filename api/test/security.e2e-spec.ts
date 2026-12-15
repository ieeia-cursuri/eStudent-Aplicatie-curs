import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAB_PASSWORD, startApp, tokenFor } from './app.js';

// Securitatea, verificata prin teste: rolurile (capitolul 10) si limitarea incercarilor (14.5).
describe('Securitatea (API)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await startApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('un student nu vede fisa (si notele) altui student, dar o vede pe a lui', async () => {
    const token = await tokenFor(app, 'ioana.andries'); // studentul cu pk_student = 1
    const r = await request(app.getHttpServer())
      .get('/api/studenti/2')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
    expect(r.body.message).toBe('Nu aveți dreptul să faceți această operație');
    await request(app.getHttpServer()).get('/api/situatia-mea').set('Authorization', `Bearer ${token}`).expect(200);
  });

  it('dupa 5 incercari intr-un minut pentru acelasi cont: 429', async () => {
    const signIn = (parola: string) =>
      request(app.getHttpServer()).post('/api/autentificare').send({ nume_utilizator: 'profesor', parola });
    for (let i = 0; i < 5; i++) await signIn('gresita').expect(401);
    const r = await signIn(LAB_PASSWORD).expect(429); // nici parola corecta nu mai trece
    expect(r.body.message).toBe('Prea multe încercări de autentificare. Încercați din nou peste un minut.');
  });
});
