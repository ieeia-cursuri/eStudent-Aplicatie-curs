import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LAB_PASSWORD, startApp } from './app.js';

// Test de API (e2e): toata aplicatia, cu baza de test, prin cereri HTTP adevarate.
describe('Autentificarea (API)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await startApp(); // o data, inaintea tuturor testelor din fisier
  });

  afterAll(async () => {
    await app.close();
  });

  it('cu parola corecta: 200, tokenul si utilizatorul', async () => {
    const r = await request(app.getHttpServer())
      .post('/api/autentificare')
      .send({ nume_utilizator: 'secretariat', parola: LAB_PASSWORD })
      .expect(200);
    expect(r.body.token.split('.')).toHaveLength(3); // un JWT: antet.continut.semnatura
    expect(r.body.utilizator).toMatchObject({ nume_utilizator: 'secretariat', rol: 'secretariat' });
  });

  it('fara token, rutele protejate raspund 401', async () => {
    const r = await request(app.getHttpServer()).get('/api/studenti').expect(401);
    expect(r.body.message).toBe('Autentificați-vă');
  });
});
