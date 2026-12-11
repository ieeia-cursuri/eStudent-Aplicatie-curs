import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';

// Rapoartele, pe datele din sql/02_date.sql (baza de test)
describe('Rapoartele (e2e)', () => {
  let app: INestApplication<App>;
  let agent: Awaited<ReturnType<typeof signedIn>>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    agent = await signedIn(app, 'profesor');
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/rapoarte/distributia-notelor?an=2: notele 1..10 si numarul lor', async () => {
    const r = await agent.get('/api/rapoarte/distributia-notelor?an=2').expect(200);
    expect(r.body.map((d: { numar: number }) => d.numar)).toEqual([0, 0, 0, 2, 3, 5, 5, 6, 6, 5]);
    expect(r.body[0]).toEqual({ nota: 1, numar: 0 });
  });

  it('GET /api/rapoarte/grupe?an=2: media si promovatii fiecarei grupe', async () => {
    const r = await agent.get('/api/rapoarte/grupe?an=2').expect(200);
    expect(r.body).toEqual([
      { pk_grupa: 2, cod_grupa: '6302', studenti: 2, promovati: 2, media: 7.5 },
      { pk_grupa: 3, cod_grupa: '6401', studenti: 3, promovati: 3, media: 7.5 },
      { pk_grupa: 4, cod_grupa: '6402', studenti: 3, promovati: 2, media: 6.2 },
      { pk_grupa: 5, cod_grupa: '6403', studenti: 6, promovati: 6, media: 7.88 },
    ]);
  });

  it('un an inexistent: 404; un parametru gresit: 400; un student: 403', async () => {
    await agent.get('/api/rapoarte/grupe?an=99').expect(404);
    await agent.get('/api/rapoarte/distributia-notelor?an=abc').expect(400);
    const student = await signedIn(app, 'ioana.andries');
    await student.get('/api/rapoarte/grupe?an=2').expect(403);
  });

  it('parametrul $queryRaw nu poate schimba comanda SQL (injectie)', async () => {
    // textul ajunge la ParseIntPipe si este refuzat; chiar si un numar ajunge in SQL ca parametru
    await agent.get('/api/rapoarte/grupe?an=2%3B%20DROP%20TABLE%20note').expect(400);
    const r = await agent.get('/api/rapoarte/distributia-notelor?an=2').expect(200);
    expect(r.body).toHaveLength(10); // tabela note exista in continuare
  });
});
