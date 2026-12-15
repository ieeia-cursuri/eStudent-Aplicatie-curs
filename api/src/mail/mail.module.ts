import { Global, Module } from '@nestjs/common';
import { BrevoMailService } from './brevo-mail.service.js';
import { ConsoleMailService } from './console-mail.service.js';
import { MailService } from './mail.service.js';

// Alege implementarea dupa configurare: cu cheie API -> Brevo, fara cheie -> consola.
export function createMailService(env: NodeJS.ProcessEnv = process.env): MailService {
  const apiKey = env['BREVO_API_KEY']?.trim();
  if (!apiKey) return new ConsoleMailService();
  return new BrevoMailService({
    apiKey,
    senderEmail: env['MAIL_EXPEDITOR'] ?? '',
    senderName: env['MAIL_EXPEDITOR_NUME'] || 'eStudent',
    sandbox: env['BREVO_SANDBOX'] === '1',
    timeoutMs: 10_000,
  });
}

// Modulul mailului. Providerul este "custom": tokenul este clasa abstracta MailService,
// iar obiectul il construieste o functie (useFactory), nu NestJS cu new.
// @Global(): MailService se poate injecta in orice modul, fara import.
@Global()
@Module({
  providers: [{ provide: MailService, useFactory: () => createMailService() }],
  exports: [MailService],
})
export class MailModule {}
