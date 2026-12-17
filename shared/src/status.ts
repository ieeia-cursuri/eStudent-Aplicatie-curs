// Raspunsul rutei GET /api/stare (capitolul 1).
export interface ServerStatus {
  aplicatie: string;
  versiune: string;
  ora: string; // momentul raspunsului, in format ISO 8601 (JSON nu are un tip pentru date calendaristice)
}
