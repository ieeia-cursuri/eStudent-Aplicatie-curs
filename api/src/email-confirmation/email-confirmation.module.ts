import { Module } from '@nestjs/common';
import { EmailConfirmationController } from './email-confirmation.controller.js';
import { EmailConfirmationService } from './email-confirmation.service.js';

// Confirmarea adresei de email (capitolul 12). MailService vine din MailModule (global).
@Module({
  controllers: [EmailConfirmationController],
  providers: [EmailConfirmationService],
  exports: [EmailConfirmationService], // il foloseste si StudentsController, dupa salvare
})
export class EmailConfirmationModule {}
