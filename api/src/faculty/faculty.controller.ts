import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Domain, Group, Specialization } from '@estudent/shared';
import { FacultyService } from './faculty.service.js';

// Rutele structurii facultatii. Controlerul doar primeste cererea si
// deleaga munca serviciului. Tipurile raspunsurilor vin din shared/: daca
// serviciul ar intoarce altceva decat asteapta interfata, compilarea se opreste.
@ApiTags('structura')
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

  // GET /api/ani-universitari (capitolul 7: catalogul se alege pe ani)
  @Get('ani-universitari')
  findAcademicYears() {
    return this.faculty.findAcademicYears();
  }
}
