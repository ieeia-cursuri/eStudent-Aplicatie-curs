import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { PrismaExceptionFilter } from './common/prisma-exception.filter.js';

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
  // erorile bazei de date devin raspunsuri 409 / 404 cu mesaje clare (capitolul 6)
  app.useGlobalFilters(new PrismaExceptionFilter());
  // documentatia API-ului, generata din controlere si DTO-uri: /api/docs (capitolul 6)
  const config = new DocumentBuilder()
    .setTitle('eStudent API')
    .setDescription('Studenții și notele facultății')
    .setVersion('0.1.0')
    // tokenul se da in antetul Authorization (butonul Authorize din pagina documentatiei)
    .addBearerAuth()
    .addSecurityRequirements('bearer')
    .build();
  SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config));
}
