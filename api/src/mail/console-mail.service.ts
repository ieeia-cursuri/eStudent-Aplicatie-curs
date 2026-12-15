import { Logger } from '@nestjs/common';
import { MailService, type MailMessage } from './mail.service.js';

// Varianta fara cheie API (BREVO_API_KEY lipseste): mailul nu pleaca nicaieri,
// iar continutul lui (cu linkul de confirmare) se scrie in consola serverului.
// Asa aplicatia merge si fara cont Brevo, pe orice calculator din laborator.
export class ConsoleMailService extends MailService {
  private readonly logger = new Logger('Mail');

  send(message: MailMessage): Promise<void> {
    this.logger.warn(
      `BREVO_API_KEY lipseste: mailul NU se trimite. Catre ${message.to}, "${message.subject}":\n${message.text}`,
    );
    return Promise.resolve();
  }
}
