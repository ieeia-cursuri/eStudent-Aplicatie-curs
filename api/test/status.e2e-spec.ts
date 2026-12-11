import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

// Test e2e (end-to-end): pornim toata aplicatia si trimitem cereri HTTP reale.
describe('GET /api/stare (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('raspunde 200 cu JSON', async () => {
    const r = await request(app.getHttpServer()).get('/api/stare').expect(200);
    expect(r.headers['content-type']).toMatch(/application\/json/);
    expect(r.body).toMatchObject({ aplicatie: 'eStudent', versiune: '0.1.0' });
  });

  it('GET /api/stare/baza: baza de date raspunde, fara autentificare', async () => {
    const r = await request(app.getHttpServer()).get('/api/stare/baza').expect(200);
    expect(r.body).toEqual({ baza_de_date: 'ok' });
  });

  it('o ruta inexistenta da 404', async () => {
    await request(app.getHttpServer()).get('/api/nu-exista').expect(404);
  });
});
