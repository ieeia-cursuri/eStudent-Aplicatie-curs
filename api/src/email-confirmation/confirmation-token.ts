import { createHash, randomBytes } from 'node:crypto';

// Cat timp ramane valabil un link de confirmare
export const TOKEN_HOURS = 24;

// Un token nou: 32 de octeti aleatori (generatorul criptografic al sistemului),
// scrisi ca text "base64url" (43 de caractere, se pot pune direct intr-o adresa web).
export function newToken(): string {
  return randomBytes(32).toString('base64url');
}

// In baza de date pastram doar amprenta SHA-256 a tokenului (64 de cifre hexa).
// Cine citeste baza nu poate reconstrui linkul; serverul compara amprentele.
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// Momentul expirarii, socotit de la "acum"
export function expiresAt(now: Date = new Date()): Date {
  return new Date(now.getTime() + TOKEN_HOURS * 60 * 60 * 1000);
}
