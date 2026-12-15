// Capitolul 11: rapoartele.

// O linie din distributia notelor: nota si cate note de acea valoare s-au dat
// (raspunsul la GET /api/rapoarte/distributia-notelor este o lista de 10 linii, notele 1..10)
export interface GradeBucket {
  nota: number;
  numar: number;
}

// Rezultatele unei grupe intr-un an universitar (o linie din raportul pe grupe)
export interface GroupReport {
  pk_grupa: number;
  cod_grupa: string;
  studenti: number; // studentii inscrisi
  promovati: number; // au note si toate sunt cel putin 5
  media: number | null; // media tuturor notelor grupei; null daca nu are note
}
