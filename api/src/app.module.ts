import { Module } from '@nestjs/common';
import { FacultyModule } from './faculty/faculty.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StatusModule } from './status/status.module.js';

// Modulul radacina: aici se aduna toate modulele aplicatiei.
@Module({
  imports: [PrismaModule, StatusModule, FacultyModule],
})
export class AppModule {}
