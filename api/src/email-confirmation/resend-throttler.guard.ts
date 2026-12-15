import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

// Capitolul 14: limita pentru "Retrimite mailul" (capitolul 12). Fiecare mail consuma din
// limita zilnica a contului Brevo (300 pe zi, in planul gratuit) si ajunge in casuta studentului.
// Cheia este studentul din adresa (/api/studenti/:id/confirmare-email), nu adresa IP:
// oricine ar apasa butonul, acelasi student primeste cel mult 3 mailuri in 15 minute.
// Limita (3 in 15 minute) este pe ruta, cu @Throttle, in EmailConfirmationController.
@Injectable()
export class ResendThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, any>): Promise<string> {
    const params = req.params as { id?: string } | undefined;
    return `student:${params?.id ?? ''}`;
  }

  // mesajul nostru, in locul celui din ThrottlerModule (care este pentru autentificare)
  protected override async getErrorMessage(): Promise<string> {
    return 'S-au trimis deja 3 mailuri de confirmare pentru acest student. Încercați din nou peste 15 minute.';
  }
}
