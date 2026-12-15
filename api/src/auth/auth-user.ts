// Datele din token (payload): cine este utilizatorul. "sub" (subject) este numele standard
// pentru identificatorul utilizatorului intr-un JWT. Tokenul este semnat, dar NU criptat:
// oricine il poate citi, deci nu punem in el nimic secret (nicio parola, niciun hash).
export interface TokenPayload {
  sub: number;
  nume_utilizator: string;
}
