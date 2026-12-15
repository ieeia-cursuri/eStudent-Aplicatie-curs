// Contractul "un serviciu care trimite mailuri" (capitolul 12).
// Restul aplicatiei cere un MailService si nu stie cine trimite de fapt mailul:
// Brevo (serviciul web), consola (fara cheie API) sau, mai tarziu, un serviciu fals.

// Un mesaj de trimis: destinatarul, subiectul, continutul (HTML si text simplu)
export interface MailMessage {
  to: string;
  toName?: string;
  subject: string;
  html: string;
  text: string;
}

// Clasa abstracta: descrie metodele, dar nu le implementeaza; nu se poate crea cu new.
// Spre deosebire de o interfata, ea exista si dupa compilare, deci NestJS o poate folosi
// ca token de injectare: "da-mi un MailService" -> obiectul inregistrat in MailModule.
export abstract class MailService {
  // Trimite mesajul. Arunca MailDeliveryError daca mailul nu a putut fi trimis.
  abstract send(message: MailMessage): Promise<void>;
}

// Eroarea unui serviciu de mail, cu un mesaj pe care il poate citi utilizatorul.
// status = codul HTTP primit de la serviciul web (lipseste la o problema de retea).
export class MailDeliveryError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'MailDeliveryError';
  }
}
