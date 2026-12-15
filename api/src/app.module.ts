import { Module } from '@nestjs/common';
import { EnrolmentsModule } from './enrolments/enrolments.module.js';
import { FacultyModule } from './faculty/faculty.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { StatusModule } from './status/status.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { StudentsModule } from './students/students.module.js';
import { MailModule } from './mail/mail.module.js';
import { EmailConfirmationModule } from './email-confirmation/email-confirmation.module.js';

// Modulul radacina: aici se aduna toate modulele aplicatiei.
@Module({
  imports: [
    PrismaModule,
    AuthModule,
    StatusModule,
    FacultyModule,
    StudentsModule,
    CatalogModule,
    EnrolmentsModule,
    ReportsModule,
    MailModule,
    EmailConfirmationModule,
  ],
})
export class AppModule {}
