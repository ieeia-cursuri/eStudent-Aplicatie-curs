import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { ServerStatus } from './server-status.js';

// Controlerul raspunde la cererile care incep cu /api/stare.
@ApiTags('stare')
@Controller('stare')
export class StatusController {
  // GET /api/stare: serverul spune ca functioneaza
  @Get()
  getStatus(): ServerStatus {
    return {
      aplicatie: 'eStudent',
      versiune: '0.1.0',
      ora: new Date().toISOString(),
    };
  }
}
