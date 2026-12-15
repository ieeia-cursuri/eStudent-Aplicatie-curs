import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MailService } from '../src/mail/mail.service.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { startApp, tokenFor } from './app.js';
import { FakeMailService } from './fake-mail.service.js';

// Confirmarea adresei de email (capitolul 12), cu serviciul de mail FALS:
// niciun mail real, nicio cheie API, nicio cerere catre Brevo.
describe('Confirmarea adresei de email (API, cu un serviciu de mail fals)', () => {
  let app: INestApplication<App>;
  const mail = new FakeMailService();
  let created: number | undefined;

  beforeAll(async () => {
    // MailService (clasa abstracta) este tokenul providerului: il inlocuim cu serviciul fals
    app = await startApp((builder) => builder.overrideProvider(MailService).useValue(mail));
  });

  afterAll(async () => {
    // curatenie: studentul adaugat de test se sterge (linkurile lui, odata cu el)
    if (created) await app.get(PrismaService).studenti.delete({ where: { pk_student: created } });
    await app.close();
  });

  it('studentul nou primeste un mail cu linkul, iar linkul confirma adresa', async () => {
    const token = await tokenFor(app, 'secretariat');
    const r = await request(app.getHttpServer())
      .post('/api/studenti')
      .set('Authorization', `Bearer ${token}`)
      .send({ nume_student: 'Testescu', prenume_student: 'Elena', email: 'elena.testescu@student.exemplu.ro' })
      .expect(201);
    created = r.body.pk_student;

    // "mailul" trimis: il citim din serviciul fals, nu dintr-o casuta de mail
    expect(mail.sent).toHaveLength(1);
    expect(mail.sent[0]!.to).toBe('elena.testescu@student.exemplu.ro');
    const link = /token=([\w-]+)/.exec(mail.sent[0]!.text);
    expect(link).not.toBeNull();

    // studentul deschide linkul: adresa este confirmata
    const c = await request(app.getHttpServer())
      .post('/api/confirmare-email')
      .send({ token: link![1] })
      .expect(200);
    expect(c.body.email).toBe('elena.testescu@student.exemplu.ro');
  });
});
