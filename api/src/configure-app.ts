import type { INestApplication } from '@nestjs/common';

// Setarile comune ale aplicatiei, folosite si de main.ts si de testele e2e,
// ca serverul pornit in teste sa se comporte exact ca cel real.
export function configureApp(app: INestApplication): void {
  // toate rutele API-ului incep cu /api (le deosebim de paginile interfetei web)
  app.setGlobalPrefix('api');
}
