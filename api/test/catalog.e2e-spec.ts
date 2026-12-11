import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';

// Catalogul: disciplinele grupei, citirea si salvarea notelor (baza de test).
// Grupa 6403 (cheia 5) are in 2026-2027 (cheia 3) doi studenti inscrisi, inca fara note.
describe('Catalogul (e2e)', () => {
  let app: INestApplication<App>;
  // cererile trimise ca utilizator autentificat (capitolul 9)
  let agent: Awaited<ReturnType<typeof signedIn>>;
  const http = () => agent;
  const SAD1 = 7; // disciplina din specializarea si anul grupei 6403
  const POO = 1; // disciplina altei specializari

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    agent = await signedIn(app, 'profesor'); // capitolul 10: doar profesorii dau note
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/ani-universitari: cei trei ani, in ordine', async () => {
    const r = await http().get('/api/ani-universitari').expect(200);
    expect(r.body.map((a: { cod_an_universitar: string }) => a.cod_an_universitar)).toEqual([
      '2024-2025',
      '2025-2026',
      '2026-2027',
    ]);
  });

  it('GET /api/discipline?grupa=5: disciplinele grupei 6403', async () => {
    const r = await http().get('/api/discipline?grupa=5').expect(200);
    expect(r.body.map((d: { cod_disciplina: string }) => d.cod_disciplina)).toEqual(['EF', 'SAD1', 'IB']);
    await http().get('/api/discipline?grupa=99').expect(404);
    await http().get('/api/discipline').expect(400);
  });

  it('GET /api/catalog: studentii grupei, cu notele lor', async () => {
    const r = await http().get(`/api/catalog?grupa=5&disciplina=${SAD1}&an=2`).expect(200);
    expect(r.body).toMatchObject({ grupa: '6403', an_universitar: '2025-2026' });
    expect(r.body.randuri.length).toBeGreaterThan(0);
    expect(r.body.randuri.every((x: { nota: number | null }) => x.nota === null || x.nota >= 1)).toBe(true);
  });

  it('o disciplina a altei specializari: 400', async () => {
    const r = await http().get(`/api/catalog?grupa=5&disciplina=${POO}&an=3`).expect(400);
    expect(r.body.message).toBe('Disciplina POO nu se studiază în grupa 6403');
  });

  it('PUT /api/catalog: adauga, modifica si sterge note', async () => {
    const url = `/api/catalog?grupa=5&disciplina=${SAD1}&an=3`;
    const before = (await http().get(url).expect(200)).body.randuri;
    expect(before).toHaveLength(2);
    expect(before.every((x: { nota: number | null }) => x.nota === null)).toBe(true);
    const [a, b] = before.map((x: { pk_student_grupa: number }) => x.pk_student_grupa);
    const save = (note: object[]) =>
      http().put('/api/catalog').send({ grupa: 5, disciplina: SAD1, an: 3, data_examen: '2027-01-25', note });

    // doua note noi
    let r = await save([
      { pk_student_grupa: a, nota: 9 },
      { pk_student_grupa: b, nota: 4 },
    ]).expect(200);
    expect(r.body).toEqual({ adaugate: 2, modificate: 0, sterse: 0 });
    const after = (await http().get(url)).body.randuri;
    expect(after.map((x: { nota: number }) => x.nota)).toEqual([9, 4]);
    expect(after[0].data_examen).toMatch(/^2027-01-25/);

    // o modificare si o stergere; la sfarsit baza ramane ca la inceput
    r = await save([
      { pk_student_grupa: a, nota: 10 },
      { pk_student_grupa: b, nota: null },
    ]).expect(200);
    expect(r.body).toEqual({ adaugate: 0, modificate: 1, sterse: 1 });
    r = await save([{ pk_student_grupa: a, nota: null }]).expect(200);
    expect(r.body).toEqual({ adaugate: 0, modificate: 0, sterse: 1 });
  });

  it('PUT /api/catalog: nota 11 si studentii altei grupe sunt refuzati', async () => {
    const base = { grupa: 5, disciplina: SAD1, an: 3, data_examen: '2027-01-25' };
    const r = await http()
      .put('/api/catalog')
      .send({ ...base, note: [{ pk_student_grupa: 1, nota: 11 }] })
      .expect(400);
    expect(JSON.stringify(r.body.message)).toContain('Nota este între 1 și 10');
    const s = await http()
      .put('/api/catalog')
      .send({ ...base, note: [{ pk_student_grupa: 1, nota: 9 }] })
      .expect(400);
    expect(s.body.message).toBe('Unii studenți nu sunt înscriși în această grupă în anul universitar ales');
  });
});
