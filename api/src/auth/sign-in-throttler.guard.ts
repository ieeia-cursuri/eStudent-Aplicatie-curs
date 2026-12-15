import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

// Capitolul 14: limitarea incercarilor de autentificare (impotriva ghicirii parolelor).
// ThrottlerGuard numara cererile dupa o cheie ("tracker"); implicit, cheia este adresa IP.
// Intr-un laborator, toti studentii ies pe internet cu ACEEASI adresa: limita pe adresa
// i-ar bloca pe toti dupa 5 autentificari. De aceea cheia este adresa + numele de utilizator:
// cine incearca parole la un cont este oprit, iar colegii se autentifica in continuare.
@Injectable()
export class SignInThrottlerGuard extends ThrottlerGuard {
  protected override async getTracker(req: Record<string, any>): Promise<string> {
    const body = req.body as { nume_utilizator?: unknown } | undefined;
    const username = typeof body?.nume_utilizator === 'string' ? body.nume_utilizator.trim().toLowerCase() : '';
    return `${String(req.ip)}|${username}`;
  }
}
