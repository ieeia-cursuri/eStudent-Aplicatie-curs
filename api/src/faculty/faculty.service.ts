import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

// Serviciul "structura facultatii": citeste domeniile, specializarile si grupele.
// Nu stie nimic despre HTTP; il foloseste controlerul.
@Injectable()
export class FacultyService {
  // NestJS ne da (injecteaza) PrismaService; nu il cream noi cu "new"
  constructor(private readonly prisma: PrismaService) {}

  findDomains() {
    return this.prisma.domenii.findMany({ orderBy: { cod_domeniu: 'asc' } });
  }

  findSpecializations() {
    return this.prisma.specializari.findMany({ orderBy: { cod_specializare: 'asc' } });
  }

  findGroups() {
    return this.prisma.grupe.findMany({ orderBy: { cod_grupa: 'asc' } });
  }

  findAcademicYears() {
    return this.prisma.ani_universitari.findMany({ orderBy: { cod_an_universitar: 'asc' } });
  }
}
