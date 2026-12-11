import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// Inscrierea in anul universitar nou (baza de test).
// In 2026-2027 (cheia 3) sunt inscrisi doar 4 dintre cei 20 de studenti; Hogas Ionel (cheia 7) este unul dintre ei.
describe('Inscrierile (e2e)', () => {
  let app: INestApplication<App>;
  // cererile trimise ca utilizator autentificat (capitolul 9)
  let agent: Awaited<ReturnType<typeof signedIn>>;
  let prisma: PrismaService;
  const http = () => agent;
  const AN_NOU = 3;
  const GRUPA_6401 = 3;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    agent = await signedIn(app);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    // baza ramane cum a fost: stergem inscrierile facute de teste
    await prisma.studenti_grupe.deleteMany({
      where: { pk_student: { in: [1, 2, 3] }, pk_an_universitar: AN_NOU },
    });
    await app.close();
  });

  it('GET /api/inscrieri/candidati: studentii neinscrisi in anul dat', async () => {
    const r = await http().get(`/api/inscrieri/candidati?an=${AN_NOU}`).expect(200);
    expect(r.body).toHaveLength(16);
    expect(r.body[0]).toEqual({
      pk_student: 1,
      nume_student: 'Andrieș',
      prenume_student: 'Ioana',
      ultima_grupa: '6401 (2025-2026)',
    });
    expect(r.body.some((s: { pk_student: number }) => s.pk_student === 7)).toBe(false);
  });

  it('POST /api/inscrieri: inscrie toti studentii din lista', async () => {
    const r = await http()
      .post('/api/inscrieri')
      .send({ pk_grupa: GRUPA_6401, pk_an_universitar: AN_NOU, studenti: [1, 2, 2] })
      .expect(201);
    expect(r.body).toEqual({ inscrisi: 2 }); // cheia 2 trimisa de doua ori conteaza o data
    const g = await http().get(`/api/inscrieri?grupa=${GRUPA_6401}&an=${AN_NOU}`).expect(200);
    expect(g.body.map((s: { pk_student: number }) => s.pk_student)).toEqual([1, 2]);
  });

  it('un student deja inscris in acel an: 409 si nu se inscrie niciunul', async () => {
    const r = await http()
      .post('/api/inscrieri')
      .send({ pk_grupa: GRUPA_6401, pk_an_universitar: AN_NOU, studenti: [3, 7] })
      .expect(409);
    expect(r.body.message).toBe(
      'Unul dintre studenți este deja înscris în acest an universitar; nu s-a înscris niciunul',
    );
    // tranzactia a anulat si inscrierea studentului 3, facuta inaintea celei care a esuat
    const n = await prisma.studenti_grupe.count({ where: { pk_student: 3, pk_an_universitar: AN_NOU } });
    expect(n).toBe(0);
  });

  it('date gresite: 400 sau 404', async () => {
    const r = await http()
      .post('/api/inscrieri')
      .send({ pk_grupa: GRUPA_6401, pk_an_universitar: AN_NOU, studenti: [] })
      .expect(400);
    expect(r.body.message).toEqual(['Alegeți cel puțin un student']);
    await http()
      .post('/api/inscrieri')
      .send({ pk_grupa: GRUPA_6401, studenti: [4] })
      .expect(400);
    await http()
      .post('/api/inscrieri')
      .send({ pk_grupa: 99, pk_an_universitar: AN_NOU, studenti: [4] })
      .expect(404);
    const s = await http()
      .post('/api/inscrieri')
      .send({ pk_grupa: GRUPA_6401, pk_an_universitar: AN_NOU, studenti: [4, 999] })
      .expect(400);
    expect(s.body.message).toBe('Unii studenți din listă nu există');
  });
});
