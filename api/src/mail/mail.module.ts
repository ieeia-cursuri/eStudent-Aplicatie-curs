import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config/environment.js';
import { BrevoMailService } from './brevo-mail.service.js';
import { ConsoleMailService } from './console-mail.service.js';
import { MailService } from './mail.service.js';

// Setarile serviciului de email, din configurarea verificata la pornire (capitolul 13)
export type MailSettings = Pick<AppConfig, 'BREVO_API_KEY' | 'MAIL_EXPEDITOR' | 'MAIL_EXPEDITOR_NUME' | 'BREVO_SANDBOX'>;

// Alege implementarea dupa configurare: cu cheie API -> Brevo, fara cheie -> consola.
export function createMailService(settings: MailSettings): MailService {
  if (!settings.BREVO_API_KEY) return new ConsoleMailService();
  return new BrevoMailService({
    apiKey: settings.BREVO_API_KEY,
    senderEmail: settings.MAIL_EXPEDITOR,
    senderName: settings.MAIL_EXPEDITOR_NUME,
    sandbox: settings.BREVO_SANDBOX,
    timeoutMs: 10_000,
  });
}

// Modulul mailului. Providerul este "custom": tokenul este clasa abstracta MailService,
// iar obiectul il construieste o functie (useFactory), nu NestJS cu new.
// Capitolul 13: inject spune ce primeste useFactory (ConfigService, ca la JwtModule).
// @Global(): MailService se poate injecta in orice modul, fara import.
@Global()
@Module({
  providers: [
    {
      provide: MailService,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) =>
        createMailService({
          BREVO_API_KEY: config.get('BREVO_API_KEY', { infer: true }),
          MAIL_EXPEDITOR: config.get('MAIL_EXPEDITOR', { infer: true }),
          MAIL_EXPEDITOR_NUME: config.get('MAIL_EXPEDITOR_NUME', { infer: true }),
          BREVO_SANDBOX: config.get('BREVO_SANDBOX', { infer: true }),
        }),
    },
  ],
  exports: [MailService],
})
export class MailModule {}
