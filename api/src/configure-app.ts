import { ValidationPipe, type INestApplication } from '@nestjs/common';

// Setarile comune ale aplicatiei, intr-o functie separata de main.ts: in capitolul 14,
// testele pornesc serverul cu exact aceleasi setari ca cel real.
export function configureApp(app: INestApplication): void {
  // toate rutele API-ului incep cu /api (le deosebim de paginile interfetei web)
  app.setGlobalPrefix('api');
  // verifica toate DTO-urile primite in corpul cererilor (capitolul 5):
  //   whitelist             - campurile care nu sunt in DTO sunt eliminate;
  //   forbidNonWhitelisted  - ... sau, mai strict, cererea este respinsa cu 400;
  //   stopAtFirstError      - pentru fiecare camp, doar prima regula incalcata (un mesaj pe camp).
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, stopAtFirstError: true }),
  );
}
