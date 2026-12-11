import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';

// Rolurile: ce poate face fiecare cont de laborator (baza de test, sql/04_utilizatori.sql)
describe('Rolurile (e2e)', () => {
  let app: INestApplication<App>;
  let secretariat: Awaited<ReturnType<typeof signedIn>>;
  let profesor: Awaited<ReturnType<typeof signedIn>>;
  let student: Awaited<ReturnType<typeof signedIn>>;
  const forbidden = {
    message: 'Nu aveți dreptul să faceți această operație',
    error: 'Forbidden',
    statusCode: 403,
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    secretariat = await signedIn(app, 'secretariat');
    profesor = await signedIn(app, 'profesor');
    student = await signedIn(app, 'ioana.andries');
  });

  afterAll(async () => {
    await app.close();
  });

  it('studentii: profesorul ii vede, dar nu ii modifica; studentul nu ii vede', async () => {
    await profesor.get('/api/studenti').expect(200);
    await profesor.get('/api/studenti/8').expect(200);
    const r = await profesor.patch('/api/studenti/8').send({ email: 'x@y.ro' }).expect(403);
    expect(r.body).toEqual(forbidden);
    await profesor.delete('/api/studenti/8').expect(403);
    await student.get('/api/studenti').expect(403);
    await student.get('/api/studenti/2').expect(403);
  });

  it('inscrierile: doar secretariatul', async () => {
    await secretariat.get('/api/inscrieri/candidati?an=3').expect(200);
    await profesor.get('/api/inscrieri/candidati?an=3').expect(403);
    await profesor
      .post('/api/inscrieri')
      .send({ pk_grupa: 3, pk_an_universitar: 3, studenti: [1] })
      .expect(403);
  });

  it('catalogul: secretariatul il vede, doar profesorul da note', async () => {
    await secretariat.get('/api/catalog?grupa=5&disciplina=7&an=2').expect(200);
    const body = { grupa: 5, disciplina: 7, an: 3, data_examen: '2027-01-20', note: [] };
    await secretariat.put('/api/catalog').send(body).expect(403);
    await student.get('/api/catalog?grupa=5&disciplina=7&an=2').expect(403);
    // o lista goala de note nu schimba nimic, dar arata ca profesorul are dreptul
    await profesor.put('/api/catalog').send(body).expect(200);
  });

  it('GET /api/situatia-mea: studentul isi vede propria fisa; ceilalti nu au fisa', async () => {
    const r = await student.get('/api/situatia-mea').expect(200);
    expect(r.body).toMatchObject({ pk_student: 1, nume_student: 'Andrieș', prenume_student: 'Ioana' });
    expect(r.body.studenti_grupe.length).toBeGreaterThan(0);
    await secretariat.get('/api/situatia-mea').expect(403);
  });

  it('structura facultatii si /api/autentificare/eu: orice utilizator autentificat', async () => {
    await student.get('/api/grupe').expect(200);
    const r = await student.get('/api/autentificare/eu').expect(200);
    expect(r.body.rol).toBe('student');
  });
});
