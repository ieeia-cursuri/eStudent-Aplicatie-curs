import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import type { ServerStatus } from './server-status.js';

// Controlerul raspunde la cererile care incep cu /api/stare.
@ApiTags('stare')
@Controller('stare')
export class StatusController {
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
}
