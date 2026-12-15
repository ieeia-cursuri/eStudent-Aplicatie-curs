import { MailService, type MailMessage } from '../src/mail/mail.service.js';

// Serviciul de mail FALS (fake), pentru teste: nu trimite nimic, doar tine minte mesajele.
// Extinde aceeasi clasa abstracta ca BrevoMailService si ConsoleMailService (capitolul 12),
// deci il putem pune in locul lor fara sa schimbam nimic in restul aplicatiei.
export class FakeMailService extends MailService {
  readonly sent: MailMessage[] = [];

  send(message: MailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}
