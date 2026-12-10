// Forma raspunsului rutei GET /api/stare.
export interface ServerStatus {
  aplicatie: string;
  versiune: string;
  ora: string; // momentul raspunsului, in format ISO 8601
}
