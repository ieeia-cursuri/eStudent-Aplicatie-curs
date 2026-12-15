// Capitolul 9: autentificarea.

// Cererea POST /api/autentificare: numele de utilizator si parola
export interface SignIn {
  nume_utilizator: string;
  parola: string;
}

// Capitolul 10: rolurile, ca uniune de texte (nu enum: shared/ contine doar tipuri).
// Aceleasi valori ca in constrangerea ck_utilizatori_rol din baza de date.
export type Role = 'secretariat' | 'profesor' | 'student';

// Utilizatorul autentificat, asa cum il trimite serverul (fara hash-ul parolei)
export interface AuthUser {
  pk_utilizator: number;
  nume_utilizator: string;
  nume_complet: string;
  rol: Role; // capitolul 10: unul dintre cele trei roluri, nu orice text
  pk_student: number | null;
}

// Raspunsul la autentificare: tokenul si utilizatorul. Interfata il pastreaza ca sesiune.
export interface Session {
  token: string;
  utilizator: AuthUser;
}
