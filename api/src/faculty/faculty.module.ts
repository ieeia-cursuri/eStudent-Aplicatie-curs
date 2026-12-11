import { Module } from '@nestjs/common';
import { FacultyController } from './faculty.controller.js';
import { FacultyService } from './faculty.service.js';

// Modulul "structura facultatii": domenii, specializari, grupe.
@Module({
  controllers: [FacultyController],
  providers: [FacultyService],
})
export class FacultyModule {}
