import { Controller, Get } from '@nestjs/common';
import type { Domain, Group, Specialization } from '@estudent/shared';
import { FacultyService } from './faculty.service.js';

// Rutele structurii facultatii. Controlerul doar primeste cererea si
// deleaga munca serviciului. Tipurile raspunsurilor vin din shared/: daca
// serviciul ar intoarce altceva decat asteapta interfata, compilarea se opreste.
@Controller()
export class FacultyController {
  constructor(private readonly faculty: FacultyService) {}

  // GET /api/domenii
  @Get('domenii')
  findDomains(): Promise<Domain[]> {
    return this.faculty.findDomains();
  }

  // GET /api/specializari
  @Get('specializari')
  findSpecializations(): Promise<Specialization[]> {
    return this.faculty.findSpecializations();
  }

  // GET /api/grupe
  @Get('grupe')
  findGroups(): Promise<Group[]> {
    return this.faculty.findGroups();
  }
}
