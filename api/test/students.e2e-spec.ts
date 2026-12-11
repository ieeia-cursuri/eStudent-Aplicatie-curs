import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';

// Lista studentilor: cautare, paginare, validarea parametrilor (baza de test, 20 de studenti).
describe('GET /api/studenti (e2e)', () => {
  let app: INestApplication<App>;
  // cererile trimise ca utilizator autentificat (capitolul 9)
  let agent: Awaited<ReturnType<typeof signedIn>>;
  const get = (url: string) => agent.get(url);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    agent = await signedIn(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('prima pagina: 10 studenti din 20, ordonati dupa nume', async () => {
    const r = await get('/api/studenti').expect(200);
    expect(r.body).toMatchObject({ total: 20, pagina: 1, pe_pagina: 10 });
    expect(r.body.elemente).toHaveLength(10);
    expect(r.body.elemente[0]).toEqual({
      pk_student: 1,
      nume_student: 'Andrieș',
      prenume_student: 'Ioana',
      nr_matricol: 1001,
      email: 'ioana.andries@student.exemplu.ro',
    });
    // Burlacu Cosmin inaintea lui Burlacu Lucian (a doua cheie de ordonare: prenumele)
    expect(r.body.elemente[2].prenume_student).toBe('Cosmin');
    expect(r.body.elemente[3].prenume_student).toBe('Lucian');
  });

  it('a patra pagina de cate 5: ultimii 5 studenti', async () => {
    const r = await get('/api/studenti?pagina=4&pe_pagina=5').expect(200);
    expect(r.body.elemente.map((s: { nume_student: string }) => s.nume_student)).toEqual([
      'Pavel',
      'Proca',
      'Puiu',
      'Simionescu',
      'Tănase',
    ]);
  });

  it('cautarea nu tine cont de literele mari si mici, in nume si in prenume', async () => {
    const r = await get('/api/studenti?cautare=BURL').expect(200);
    expect(r.body.total).toBe(2);
    const r2 = await get('/api/studenti?cautare=ionel').expect(200);
    expect(r2.body.elemente.map((s: { nume_student: string }) => s.nume_student)).toEqual(['Hogaș', 'Pavel']);
  });

  it('parametrii gresiti dau 400 Bad Request', async () => {
    await get('/api/studenti?pagina=abc').expect(400);
    await get('/api/studenti?pagina=0').expect(400);
    await get('/api/studenti?pe_pagina=1000').expect(400);
  });
});
