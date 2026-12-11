import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { signedIn } from './sign-in.js';

// Capitolul 12: exportul catalogului (CSV) si importul studentilor dintr-un fisier CSV.
describe('Importul si exportul (e2e)', () => {
  let app: INestApplication<App>;
  let secretariat: Awaited<ReturnType<typeof signedIn>>;
  let prisma: PrismaService;
  const HEADER = 'nume_student;prenume_student;nr_matricol;data_nasterii;email';
  // studentii pe care ii importa testele au numere matricole 1101, 1102: ii stergem la sfarsit
  const cleanUp = () => prisma.studenti.deleteMany({ where: { nr_matricol: { in: [1101, 1102] } } });
  // .attach(camp, continut, numele fisierului): cererea devine multipart/form-data, ca un formular cu fisier
  const upload = (csv: string, name = 'studenti.csv') =>
    secretariat.post('/api/studenti/import').attach('fisier', Buffer.from(csv, 'utf8'), name);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
    secretariat = await signedIn(app);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await cleanUp();
    await app.close();
  });

  it('GET /api/catalog/export: fisierul CSV al catalogului, cu numele lui', async () => {
    const r = await secretariat.get('/api/catalog/export?grupa=5&disciplina=7&an=2').expect(200);
    expect(r.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(r.headers['content-disposition']).toBe('attachment; filename="catalog-6403-SAD1-2025-2026.csv"');
    // textul incepe cu BOM-ul; prima linie este antetul, apoi studentii in ordinea numelui
    expect(r.text.split('\r\n').slice(0, 3)).toEqual([
      '\uFEFFNr.;Nume;Prenume;Nota;Data examenului',
      '1;Ichim;Andrei;7;2026-01-21',
      '2;Iosub;Ioan;6;2026-01-21',
    ]);
    expect(r.text.trimEnd().split('\r\n')).toHaveLength(7); // antetul + 6 studenti
  });

  it('exportul: profesorul are acces, studentul nu', async () => {
    const profesor = await signedIn(app, 'profesor');
    await profesor.get('/api/catalog/export?grupa=5&disciplina=7&an=2').expect(200);
    const student = await signedIn(app, 'ioana.andries');
    await student.get('/api/catalog/export?grupa=5&disciplina=7&an=2').expect(403);
  });

  it('POST /api/studenti/import: adauga toti studentii din fisier', async () => {
    const csv = `\uFEFF${HEADER}\r\nPopa;Ana;1101;2006-04-12;ana.popa@student.exemplu.ro\r\nRusu;Dan;1102;;\r\n`;
    const r = await upload(csv).expect(201);
    expect(r.body).toEqual({ importati: 2 });
    const added = await prisma.studenti.findMany({ where: { nr_matricol: { in: [1101, 1102] } } });
    expect(added.map((s) => s.prenume_student).sort()).toEqual(['Ana', 'Dan']);
    await cleanUp();
  });

  it('o linie gresita: 400 cu mesajele, si nu se adauga nimeni', async () => {
    const r = await upload(`${HEADER}\nPopa;Ana;1101;;\n;Dan;1102;;\n`).expect(400);
    expect(r.body.message).toEqual(['Linia 3: Numele este obligatoriu']);
    expect(await prisma.studenti.count({ where: { nr_matricol: 1101 } })).toBe(0);
  });

  it('un numar matricol care exista deja: 409, si nu se adauga nimeni', async () => {
    const r = await upload(`${HEADER}\nPopa;Ana;1101;;\nRusu;Dan;1001;;\n`).expect(409);
    expect(r.body.message).toBe('Există deja un student cu acest număr matricol');
    expect(await prisma.studenti.count({ where: { nr_matricol: 1101 } })).toBe(0);
  });

  it('fara fisier, alt tip de fisier sau alta codificare: 400', async () => {
    let r = await secretariat.post('/api/studenti/import').expect(400);
    expect(r.body.message).toBe('Alegeți un fișier CSV');
    r = await upload(`${HEADER}\nPopa;Ana;;;\n`, 'studenti.txt').expect(400);
    expect(r.body.message).toBe('Fișierul trebuie să aibă extensia .csv');
    // "Bîrsan" scris in codificarea Windows-1250 (ANSI): octetul 0xEE pentru "î" nu este UTF-8 valid
    const ansi = Buffer.concat([Buffer.from(`${HEADER}\nB`), Buffer.from([0xee]), Buffer.from('rsan;Ana;;;\n')]);
    r = await secretariat.post('/api/studenti/import').attach('fisier', ansi, 'ansi.csv').expect(400);
    expect(r.body.message).toMatch(/UTF-8/);
  });

  it('un fisier mai mare de 1 MB: 413', async () => {
    await upload(`${HEADER}\n${'x'.repeat(1024 * 1024)}`).expect(413);
  });

  it('importul: doar secretariatul', async () => {
    const profesor = await signedIn(app, 'profesor');
    await profesor
      .post('/api/studenti/import')
      .attach('fisier', Buffer.from(`${HEADER}\nPopa;Ana;;;\n`), 'studenti.csv')
      .expect(403);
  });
});
