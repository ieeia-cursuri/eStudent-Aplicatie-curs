import { Module } from '@nestjs/common';
import { EnrolmentsModule } from './enrolments/enrolments.module.js';
import { FacultyModule } from './faculty/faculty.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StatusModule } from './status/status.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { StudentsModule } from './students/students.module.js';

// Modulul radacina: aici se aduna toate modulele aplicatiei.
@Module({
  imports: [PrismaModule, StatusModule, FacultyModule, StudentsModule, CatalogModule, EnrolmentsModule],
})
export class AppModule {}
