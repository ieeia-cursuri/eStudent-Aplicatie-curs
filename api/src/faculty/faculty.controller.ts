import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FacultyService } from './faculty.service.js';

// Rutele structurii facultatii. Controlerul doar primeste cererea si
// deleaga munca serviciului.
@ApiTags('structura')
@Controller()
export class FacultyController {
  constructor(private readonly faculty: FacultyService) {}

  // GET /api/domenii
  @Get('domenii')
  findDomains() {
    return this.faculty.findDomains();
  }

  // GET /api/specializari
  @Get('specializari')
  findSpecializations() {
    return this.faculty.findSpecializations();
  }

  // GET /api/grupe
  @Get('grupe')
  findGroups() {
    return this.faculty.findGroups();
  }
}
