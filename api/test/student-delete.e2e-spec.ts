import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';

// Stergerea studentilor, erorile bazei de date traduse de PrismaExceptionFilter, documentatia.
describe('DELETE /api/studenti/:id, erori si /api/docs (e2e)', () => {
  let app: INestApplication<App>;
  // cererile trimise ca utilizator autentificat (capitolul 9)
  let agent: Awaited<ReturnType<typeof signedIn>>;
  const http = () => agent;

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

  it('un student nou (neinscris) se sterge: 204, apoi 404', async () => {
    const created = await http()
      .post('/api/studenti')
      .send({ nume_student: 'De', prenume_student: 'Sters' })
      .expect(201);
    const id = created.body.pk_student;
    const r = await http().delete(`/api/studenti/${id}`).expect(204);
    expect(r.text).toBe(''); // 204: fara corp
    await http().get(`/api/studenti/${id}`).expect(404);
    await http().delete(`/api/studenti/${id}`).expect(404);
  });

  it('un student inscris intr-o grupa nu se sterge: 409, cu mesaj', async () => {
    const r = await http().delete('/api/studenti/1').expect(409);
    expect(r.body).toEqual({
      message: 'Studentul este înscris într-o grupă și nu poate fi șters',
      error: 'Conflict',
      statusCode: 409,
    });
    await http().get('/api/studenti/1').expect(200); // studentul a ramas
  });

  it('numar matricol duplicat: 409 in loc de 500', async () => {
    const r = await http()
      .post('/api/studenti')
      .send({ nume_student: 'Alt', prenume_student: 'Student', nr_matricol: 1001 })
      .expect(409);
    expect(r.body.message).toBe('Există deja un student cu acest număr matricol');
  });

  it('email duplicat la modificare: 409', async () => {
    const r = await http()
      .patch('/api/studenti/2')
      .send({ email: 'ioana.andries@student.exemplu.ro' })
      .expect(409);
    expect(r.body.message).toBe('Există deja un student cu această adresă de email');
  });

  it('documentatia OpenAPI descrie rutele studentilor', async () => {
    const r = await http().get('/api/docs-json').expect(200);
    expect(r.body.info.title).toBe('eStudent API');
    expect(Object.keys(r.body.paths)).toEqual(
      expect.arrayContaining(['/api/studenti', '/api/studenti/{id}']),
    );
    expect(Object.keys(r.body.paths['/api/studenti/{id}']).sort()).toEqual(['delete', 'get', 'patch']);
  });
});
