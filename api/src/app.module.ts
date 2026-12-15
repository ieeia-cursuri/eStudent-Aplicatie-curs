import { Module } from '@nestjs/common';
import { FacultyModule } from './faculty/faculty.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StatusModule } from './status/status.module.js';
import { StudentsModule } from './students/students.module.js';

// Modulul radacina: aici se aduna toate modulele aplicatiei.
@Module({
  imports: [PrismaModule, StatusModule, FacultyModule, StudentsModule],
})
export class AppModule {}
