import type { Role } from './role.js';

// Datele din token (payload): cine este utilizatorul. "sub" (subject) este numele standard
// pentru identificatorul utilizatorului intr-un JWT. Tokenul este semnat, dar NU criptat:
// oricine il poate citi, deci nu punem in el nimic secret (nicio parola, niciun hash).
export interface TokenPayload {
  sub: number;
  nume_utilizator: string;
}

// Utilizatorul autentificat, asa cum il vede restul aplicatiei (fara hash-ul parolei)
export interface AuthUser {
  pk_utilizator: number;
  nume_utilizator: string;
  nume_complet: string;
  rol: Role;
  pk_student: number | null;
}
