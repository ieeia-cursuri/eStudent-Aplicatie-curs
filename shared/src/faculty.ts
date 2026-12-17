// Structura facultatii (capitolul 2): raspunsurile rutelor /api/domenii, /api/specializari, /api/grupe.
// Campurile au aceleasi nume ca in baza de date.
export interface Domain {
  pk_domeniu: number;
  cod_domeniu: string;
  descriere_domeniu: string | null;
}

export interface Specialization {
  pk_specializare: number;
  cod_specializare: string;
  descriere_specializare: string | null;
  pk_domeniu: number;
  activ: string; // 'D' = activa, 'N' = inactiva
}

export interface Group {
  pk_grupa: number;
  cod_grupa: string;
  descriere_grupa: string | null;
  pk_specializare: number;
  pk_an_studiu: number;
}
