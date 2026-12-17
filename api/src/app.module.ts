import { Module } from '@nestjs/common';
import { StatusModule } from './status/status.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { FacultyModule } from './faculty/faculty.module.js';

@Module({
  imports: [StatusModule, PrismaModule, FacultyModule],

})
export class AppModule {}
