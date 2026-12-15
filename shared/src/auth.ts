// Capitolul 9: autentificarea.

// Cererea POST /api/autentificare: numele de utilizator si parola
export interface SignIn {
  nume_utilizator: string;
  parola: string;
}

// Utilizatorul autentificat, asa cum il trimite serverul (fara hash-ul parolei)
export interface AuthUser {
  pk_utilizator: number;
  nume_utilizator: string;
  nume_complet: string;
  rol: string;
  pk_student: number | null;
}

// Raspunsul la autentificare: tokenul si utilizatorul. Interfata il pastreaza ca sesiune.
export interface Session {
  token: string;
  utilizator: AuthUser;
}
