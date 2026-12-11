import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';

// Punctul de pornire al serverului.
// 'dotenv/config' citeste fisierul .env (DATABASE_URL) inainte de orice alt cod.
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Serverul eStudent asculta pe http://localhost:${port}/api`);
}
await bootstrap();
