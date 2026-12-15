import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SecurityHeadersMiddleware } from './common/security-headers.middleware.js';
import { validateEnvironment } from './config/environment.js';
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
    // capitolul 13: configurarea din variabilele de mediu si din .env, verificata la pornire;
    // isGlobal: ConfigService se poate injecta in orice modul
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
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
export class AppModule implements NestModule {
  // capitolul 14: middleware-ul se inregistreaza in modul, cu rutele la care se aplica ('*path' = toate)
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(SecurityHeadersMiddleware).forRoutes('*path');
  }
}
