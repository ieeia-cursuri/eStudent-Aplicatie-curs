import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';

// Testele e2e ale structurii facultatii, pe baza de test (datele din sql/02_date.sql).
describe('structura facultatii (e2e)', () => {
  let app: INestApplication<App>;
  // cererile trimise ca utilizator autentificat (capitolul 9)
  let agent: Awaited<ReturnType<typeof signedIn>>;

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

  it('GET /api/domenii: cele doua domenii, ordonate dupa cod', async () => {
    const r = await agent.get('/api/domenii').expect(200);
    expect(r.body.map((d: { cod_domeniu: string }) => d.cod_domeniu)).toEqual(['CTI', 'IE']);
  });

  it('GET /api/specializari: trei specializari, cu cheia domeniului', async () => {
    const r = await agent.get('/api/specializari').expect(200);
    expect(r.body).toHaveLength(3);
    expect(r.body[0]).toMatchObject({ cod_specializare: 'EPAE', pk_domeniu: 1, activ: 'D' });
  });

  it('GET /api/grupe: sase grupe', async () => {
    const r = await agent.get('/api/grupe').expect(200);
    expect(r.body).toHaveLength(6);
    expect(r.body.find((g: { cod_grupa: string }) => g.cod_grupa === '6403')).toMatchObject({
      pk_grupa: 5,
      pk_specializare: 1,
      pk_an_studiu: 4,
    });
  });
});
