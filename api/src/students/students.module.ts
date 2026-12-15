import { Module } from '@nestjs/common';
import { EmailConfirmationModule } from '../email-confirmation/email-confirmation.module.js';
import { MyRecordController } from './my-record.controller.js';
import { StudentsController } from './students.controller.js';
import { StudentsService } from './students.service.js';

// Modulul studentilor: lista (capitolul 3), apoi fisa, adaugarea, modificarea, stergerea.
@Module({
  imports: [EmailConfirmationModule],
  controllers: [StudentsController, MyRecordController],
  providers: [StudentsService],
})
export class StudentsModule {}
