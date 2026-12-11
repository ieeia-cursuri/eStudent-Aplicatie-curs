import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Crearea si modificarea studentilor: POST si PATCH /api/studenti, cu validarea datelor.
describe('POST si PATCH /api/studenti (e2e)', () => {
  let app: INestApplication<App>;
  // cererile trimise ca utilizator autentificat (capitolul 9)
  let agent: Awaited<ReturnType<typeof signedIn>>;
  let prisma: PrismaService;
  const created: number[] = []; // studentii adaugati de teste, stersi la sfarsit

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    agent = await signedIn(app);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    // baza ramane cum era: stergem studentii creati (ruta DELETE apare in capitolul 6)
    await prisma.studenti.deleteMany({ where: { pk_student: { in: created } } });
    await app.close();
  });

  const post = (body: object) => agent.post('/api/studenti').send(body);
  const patch = (id: number | string, body: object) => agent.patch(`/api/studenti/${id}`).send(body);

  it('POST: creeaza studentul si raspunde 201 cu cheia noua', async () => {
    const r = await post({
      nume_student: 'Test',
      prenume_student: 'Student',
      nr_matricol: 9001,
      data_nasterii: '2005-09-15',
      email: 'test.student@student.exemplu.ro',
    }).expect(201);
    created.push(r.body.pk_student);
    expect(r.body).toMatchObject({ nume_student: 'Test', nr_matricol: 9001 });
    expect(r.body.data_nasterii).toMatch(/^2005-09-15/);
  });

  it('POST: doar numele si prenumele sunt obligatorii', async () => {
    const r = await post({ nume_student: 'Minim', prenume_student: 'Ana' }).expect(201);
    created.push(r.body.pk_student);
    expect(r.body).toMatchObject({ nr_matricol: null, email: null, data_nasterii: null });
  });

  it('POST: datele gresite dau 400, cu toate mesajele', async () => {
    const r = await post({
      nume_student: '',
      nr_matricol: -3,
      data_nasterii: '15.09.2005',
      email: 'nu-e-email',
    }).expect(400);
    // un singur mesaj pentru fiecare camp gresit
    expect(r.body.message).toEqual(
      expect.arrayContaining([
        'Numele este obligatoriu',
        'Prenumele este obligatoriu',
        'Numărul matricol trebuie să fie pozitiv',
        'Data nașterii are forma AAAA-LL-ZZ',
        'Adresa de email nu este validă',
      ]),
    );
    expect(r.body.message).toHaveLength(5);
  });

  it('POST: un camp necunoscut este respins', async () => {
    const r = await post({ nume_student: 'A', prenume_student: 'B', pk_student: 1 }).expect(400);
    expect(r.body.message).toContain('property pk_student should not exist');
  });

  it('PATCH: modifica doar campurile trimise', async () => {
    const id = created[0];
    const r = await patch(id, { email: 'nou@student.exemplu.ro', data_nasterii: null }).expect(200);
    expect(r.body).toMatchObject({
      nume_student: 'Test',
      nr_matricol: 9001,
      email: 'nou@student.exemplu.ro',
    });
    expect(r.body.data_nasterii).toBeNull();
  });

  it('PATCH: si aici datele sunt verificate', async () => {
    await patch(created[0], { nume_student: '' }).expect(400);
  });

  it('PATCH: student inexistent, 404', async () => {
    await patch(999, { nume_student: 'X' }).expect(404);
  });
});
