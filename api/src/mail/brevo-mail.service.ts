import { Logger } from '@nestjs/common';
import { MailDeliveryError, MailService, type MailMessage } from './mail.service.js';

// Adresa serviciului web Brevo pentru un mail tranzactional (API REST, versiunea 3)
export const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

export interface BrevoOptions {
  apiKey: string; // cheia API din contul Brevo (xkeysib-...): un secret, doar in .env
  senderEmail: string; // expeditorul, verificat in contul Brevo
  senderName: string;
  sandbox: boolean; // true: Brevo verifica cererea, dar nu trimite mailul
  timeoutMs: number; // cat asteptam raspunsul, inainte sa renuntam
}

// Trimiterea mailurilor prin serviciul web Brevo: o cerere HTTP POST cu JSON.
export class BrevoMailService extends MailService {
  private readonly logger = new Logger('Brevo');

  // fetchFn: functia fetch a lui Node.js, primita ca parametru (se poate inlocui, de exemplu intr-un test)
  constructor(
    private readonly options: BrevoOptions,
    private readonly fetchFn: typeof fetch = fetch,
  ) {
    super();
  }

  async send(message: MailMessage): Promise<void> {
    const body = {
      sender: { name: this.options.senderName, email: this.options.senderEmail },
      to: [{ email: message.to, name: message.toName }],
      subject: message.subject,
      htmlContent: message.html,
      // modul sandbox al Brevo: antetul X-Sib-Sandbox: drop, in campul "headers" al mesajului
      ...(this.options.sandbox ? { headers: { 'X-Sib-Sandbox': 'drop' } } : {}),
    };

    let response: Response;
    try {
      response = await this.fetchFn(BREVO_URL, {
        method: 'POST',
        headers: {
          'api-key': this.options.apiKey, // autentificarea: cheia, intr-un antet HTTP
          'content-type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify(body),
        // fara raspuns in timeoutMs, cererea se anuleaza (TimeoutError)
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      // nu a existat niciun raspuns: retea, DNS sau timeout
      const timeout = error instanceof Error && error.name === 'TimeoutError';
      this.logger.error(`Cererea catre Brevo a esuat: ${String(error)}`);
      throw new MailDeliveryError(
        timeout
          ? 'Serviciul de email nu a răspuns la timp. Încercați din nou peste câteva minute.'
          : 'Serviciul de email nu poate fi contactat. Verificați conexiunea la internet a serverului.',
      );
    }

    if (response.ok) {
      // 201 Created: { "messageId": "<...>" }
      const data = (await response.json().catch(() => ({}))) as { messageId?: string };
      const mode = this.options.sandbox ? ' (sandbox: Brevo nu trimite mailul)' : '';
      this.logger.log(`Mail acceptat pentru ${message.to}${mode}: ${data.messageId ?? 'fara messageId'}`);
      return;
    }

    // eroare: Brevo raspunde { "code": "...", "message": "..." }; o scriem in jurnalul serverului
    const detail = await response.text().catch(() => '');
    this.logger.error(`Brevo a raspuns ${response.status}: ${detail}`);
    throw new MailDeliveryError(userMessage(response.status), response.status);
  }
}

// Mesajul pentru utilizator, dupa codul HTTP primit de la Brevo. Detaliile tehnice raman
// in jurnalul serverului: utilizatorul nu trebuie sa vada cheia sau raspunsul brut.
export function userMessage(status: number): string {
  if (status === 401 || status === 403) {
    return 'Serverul nu are acces la serviciul de email (cheia API lipsește, nu este validă sau contul nu este activat).';
  }
  if (status === 402) return 'Contul serviciului de email nu mai are credite de trimitere.';
  if (status === 429) return 'S-au trimis prea multe mailuri. Încercați din nou mai târziu.';
  if (status >= 500) return 'Serviciul de email are o problemă temporară. Încercați din nou peste câteva minute.';
  return 'Serviciul de email a refuzat mesajul.';
}
