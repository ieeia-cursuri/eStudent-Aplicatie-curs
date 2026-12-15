import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { AppConfig } from '../config/environment.js';
import { PrismaClient } from '../generated/prisma/client.js';

// Un singur client Prisma pentru toata aplicatia, injectat in servicii.
// Clasa mosteneste PrismaClient, deci are toate metodele lui: this.prisma.studenti.findMany() ...
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  // capitolul 13: adresa bazei vine din configurarea verificata (ConfigService), nu direct din process.env.
  // ConfigService<AppConfig, true>: get('DATABASE_URL', { infer: true }) are tipul string, din AppConfig.
  constructor(config: ConfigService<AppConfig, true>) {
    // adaptorul "pg" este driverul PostgreSQL
    super({ adapter: new PrismaPg({ connectionString: config.get('DATABASE_URL', { infer: true }) }) });
  }

  // apelata de NestJS la pornire: deschidem conexiunea la baza de date
  async onModuleInit() {
    await this.$connect();
  }

  // apelata de NestJS la oprire: inchidem conexiunea
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
