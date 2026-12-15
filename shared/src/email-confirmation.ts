// Capitolul 12: confirmarea adresei de email.

// Cererea POST /api/confirmare-email: tokenul din linkul primit pe mail
export interface ConfirmEmail {
  token: string;
}

// Raspunsul la confirmare si la "Retrimite mailul": adresa si un mesaj pentru utilizator
export interface EmailConfirmation {
  email: string;
  mesaj: string;
}
