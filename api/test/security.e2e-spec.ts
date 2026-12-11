import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { LAB_PASSWORD } from './sign-in.js';

// Capitolul 14: antetele de securitate (middleware) si limitarea incercarilor de autentificare.
describe('Securitatea (e2e)', () => {
  let app: INestApplication<App>;
  const http = () => request(app.getHttpServer());
  const signIn = (nume_utilizator: string, parola: string) =>
    http().post('/api/autentificare').send({ nume_utilizator, parola });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('antetele de securitate sunt pe orice raspuns, chiar si pe 401 dat de garda', async () => {
    for (const r of [await http().get('/api/stare').expect(200), await http().get('/api/studenti').expect(401)]) {
      expect(r.headers['x-content-type-options']).toBe('nosniff');
      expect(r.headers['x-frame-options']).toBe('DENY');
      expect(r.headers['referrer-policy']).toBe('no-referrer');
      expect(r.headers['cache-control']).toBe('no-store');
      expect(r.headers['x-powered-by']).toBeUndefined();
    }
  });

  it('dupa 5 incercari intr-un minut pentru acelasi cont: 429', async () => {
    for (let i = 0; i < 5; i++) await signIn('secretariat', 'gresita').expect(401);
    const r = await signIn('secretariat', LAB_PASSWORD).expect(429); // nici parola corecta nu mai trece
    expect(r.body.message).toBe('Prea multe încercări de autentificare. Încercați din nou peste un minut.');
    expect(Number(r.headers['retry-after'])).toBeGreaterThan(0); // dupa cate secunde se poate reincerca
  });

  it('limita este pe cont: un coleg de la aceeasi adresa se autentifica in continuare', async () => {
    await signIn('profesor', LAB_PASSWORD).expect(200);
    await signIn('SECRETARIAT', LAB_PASSWORD).expect(429); // numele se compara fara litere mari
  });

  it('celelalte rute nu sunt limitate', async () => {
    for (let i = 0; i < 8; i++) await http().get('/api/stare').expect(200);
  });
});
