import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { LAB_PASSWORD } from './sign-in.js';

// Autentificarea: tokenul, garda globala si rutele publice (baza de test, sql/04_utilizatori.sql).
describe('Autentificarea (e2e)', () => {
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

  it('POST /api/autentificare: 200, tokenul si utilizatorul (fara parola)', async () => {
    const r = await signIn('secretariat', LAB_PASSWORD).expect(200);
    expect(r.body.token.split('.')).toHaveLength(3); // antet.continut.semnatura
    expect(r.body.utilizator).toEqual({
      pk_utilizator: 1,
      nume_utilizator: 'secretariat',
      nume_complet: 'Secretariatul facultății',
      rol: 'secretariat',
      pk_student: null,
    });
  });

  it('parola gresita si utilizatorul necunoscut primesc acelasi raspuns', async () => {
    const a = await signIn('secretariat', 'gresita').expect(401);
    const b = await signIn('nimeni', 'gresita').expect(401);
    expect(a.body.message).toBe('Nume de utilizator sau parolă greșită');
    expect(b.body).toEqual(a.body);
    const c = await http().post('/api/autentificare').send({}).expect(400);
    expect(c.body.message).toEqual(['Scrieți numele de utilizator', 'Scrieți parola']);
  });

  it('fara token: 401 pe rutele protejate; /api/stare ramane publica', async () => {
    const r = await http().get('/api/studenti').expect(401);
    expect(r.body.message).toBe('Autentificați-vă');
    await http().get('/api/stare').expect(200);
  });

  it('un token modificat este refuzat', async () => {
    const { token } = (await signIn('profesor', LAB_PASSWORD).expect(200)).body;
    const altered = token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA');
    const r = await http().get('/api/studenti').set('Authorization', `Bearer ${altered}`).expect(401);
    expect(r.body.message).toBe('Sesiunea a expirat sau nu este validă; autentificați-vă din nou');
  });

  it('GET /api/autentificare/eu: utilizatorul tokenului', async () => {
    const { token } = (await signIn('ioana.andries', LAB_PASSWORD).expect(200)).body;
    const r = await http().get('/api/autentificare/eu').set('Authorization', `Bearer ${token}`).expect(200);
    expect(r.body).toMatchObject({ nume_utilizator: 'ioana.andries', rol: 'student', pk_student: 1 });
  });
});
