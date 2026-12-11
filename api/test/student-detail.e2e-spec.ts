import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { signedIn } from './sign-in.js';

// Fisa studentului: GET /api/studenti/:id (baza de test, datele din sql/02_date.sql).
describe('GET /api/studenti/:id (e2e)', () => {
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

  it('Ioana Andries: datele, doi ani universitari, notele si media ponderata', async () => {
    const r = await get('/api/studenti/1').expect(200);
    expect(r.body).toMatchObject({ nume_student: 'Andrieș', prenume_student: 'Ioana', nr_matricol: 1001 });
    expect(r.body.data_nasterii).toMatch(/^2004-03-12/);

    const ani = r.body.studenti_grupe;
    expect(
      ani.map(
        (i: { ani_universitari: { cod_an_universitar: string } }) => i.ani_universitari.cod_an_universitar,
      ),
    ).toEqual(['2024-2025', '2025-2026']);
    expect(ani[0].grupe.cod_grupa).toBe('6301');
    expect(ani[0].grupe.specializari.cod_specializare).toBe('IAIE');
    // notele, in ordinea semestrelor: POO (sem. 1, 5 credite) si RC (sem. 2, 4 credite)
    expect(
      ani[0].note.map((n: { discipline: { cod_disciplina: string }; nota: number }) => [
        n.discipline.cod_disciplina,
        n.nota,
      ]),
    ).toEqual([
      ['POO', 9],
      ['RC', 10],
    ]);
    // (9 x 5 + 10 x 4) / 9 = 9.44, nu media simpla 9.50
    expect(ani[0].media_ponderata).toBe(9.44);
    expect(ani[0].credite_obtinute).toBe(9);
    expect(ani[1].media_ponderata).toBe(9.56);
  });

  it('Adelina Iacob: an nepromovat si un an fara note', async () => {
    const ani = (await get('/api/studenti/8').expect(200)).body.studenti_grupe;
    expect(ani).toHaveLength(3);
    expect(ani[1]).toMatchObject({ media_ponderata: 4, credite_obtinute: 0 });
    expect(ani[2].note).toEqual([]);
    expect(ani[2].media_ponderata).toBeNull();
  });

  it('un student fara inscrieri are lista goala', async () => {
    const r = await get('/api/studenti/6').expect(200);
    expect(r.body.nume_student).toBe('Condurache');
    expect(r.body.studenti_grupe).toEqual([]);
  });

  it('un student inexistent: 404 cu mesaj', async () => {
    const r = await get('/api/studenti/999').expect(404);
    expect(r.body.message).toBe('Studentul 999 nu exista');
  });

  it('un identificator care nu este numar: 400', async () => {
    await get('/api/studenti/abc').expect(400);
  });
});
