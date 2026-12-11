import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

// Un singur client Prisma pentru toata aplicatia, injectat in servicii.
// Clasa mosteneste PrismaClient, deci are toate metodele lui: this.prisma.studenti.findMany() ...
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    // adaptorul "pg" este driverul PostgreSQL; adresa bazei vine din variabila DATABASE_URL
    super({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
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
