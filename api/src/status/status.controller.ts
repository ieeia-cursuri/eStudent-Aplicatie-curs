import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ServerStatus } from './server-status.js';

// Controlerul raspunde la cererile care incep cu /api/stare.
@ApiTags('stare')
@Controller('stare')
export class StatusController {
  constructor(private readonly prisma: PrismaService) {}

  // GET /api/stare: serverul spune ca functioneaza
  @Public() // starea serverului se poate verifica fara autentificare
  @Get()
  getStatus(): ServerStatus {
    return {
      aplicatie: 'eStudent',
      versiune: '0.1.0',
      ora: new Date().toISOString(),
    };
  }

  // Capitolul 13: GET /api/stare/baza - serverul poate lucra cu baza de date?
  // Docker intreaba aceasta ruta (healthcheck) ca sa afle cand serverul este gata de lucru.
  // 503 Service Unavailable = serverul merge, dar nu poate raspunde acum (baza nu raspunde).
  @Public()
  @Get('baza')
  async checkDatabase(): Promise<{ baza_de_date: 'ok' }> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Baza de date nu răspunde');
    }
    return { baza_de_date: 'ok' };
  }
}
