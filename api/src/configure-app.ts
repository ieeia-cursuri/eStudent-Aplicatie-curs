import type { INestApplication } from '@nestjs/common';

// Setarile comune ale aplicatiei, intr-o functie separata de main.ts: in capitolul 14,
// testele pornesc serverul cu exact aceleasi setari ca cel real.
export function configureApp(app: INestApplication): void {
  // toate rutele API-ului incep cu /api (le deosebim de paginile interfetei web)
  app.setGlobalPrefix('api');
}
