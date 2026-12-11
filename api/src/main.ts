import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { LoggingInterceptor } from './common/logging.interceptor.js';
import type { AppConfig } from './config/environment.js';
import { configureApp } from './configure-app.js';

// Punctul de pornire al serverului.
// Capitolul 13: fisierul .env il citeste ConfigModule (AppModule), care verifica si valorile.
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  // capitolul 12: fiecare cerere apare in consola serverului (nu si in teste, ca sa nu le aglomereze)
  app.useGlobalInterceptors(new LoggingInterceptor());
  // capitolul 13: la "docker compose stop", containerul primeste semnalul SIGTERM; cu enableShutdownHooks
  // Nest inchide frumos aplicatia (onModuleDestroy: conexiunea la baza de date) inainte sa se opreasca
  app.enableShutdownHooks();
  // capitolul 14: in Docker, cererile vin prin nginx (o adresa din reteaua privata Docker). Avem
  // incredere in antetul X-Forwarded-For pus de un proxy local sau din reteaua privata, deci
  // request.ip este adresa reala a browserului (folosita de limitarea autentificarilor).
  app.set('trust proxy', 'loopback, uniquelocal');
  const config = app.get<ConfigService<AppConfig, true>>(ConfigService);
  const port = config.get('PORT', { infer: true });
  await app.listen(port);
  console.log(`Serverul eStudent asculta pe http://localhost:${port}/api`);
}
await bootstrap();
