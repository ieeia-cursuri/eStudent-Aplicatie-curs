import { Module } from '@nestjs/common';
import { MyRecordController } from './my-record.controller.js';
import { StudentsController } from './students.controller.js';
import { StudentsService } from './students.service.js';

// Modulul studentilor: lista (capitolul 3), apoi fisa, adaugarea, modificarea, stergerea.
@Module({
  controllers: [StudentsController, MyRecordController],
  providers: [StudentsService],
})
export class StudentsModule {}
