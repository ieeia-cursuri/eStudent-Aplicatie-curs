import {
  BadRequestException,
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../config/environment.js';
import { MailDeliveryError, MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { confirmationMessage } from './confirmation-message.js';
import { expiresAt, hashToken, newToken } from './confirmation-token.js';

// Confirmarea adresei de email a unui student (capitolul 12).
@Injectable()
export class EmailConfirmationService {
  // MailService este clasa abstracta: NestJS injecteaza obiectul ales in MailModule
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: ConfigService<AppConfig, true>, // capitolul 13: APP_URL
  ) {}

  // Creeaza un link nou si trimite mailul. Linkurile vechi, nefolosite, ale studentului se sterg.
  async sendLink(studentId: number): Promise<{ email: string }> {
    const student = await this.prisma.studenti.findUnique({ where: { pk_student: studentId } });
    if (!student) throw new NotFoundException(`Studentul ${studentId} nu exista`);
    if (!student.email) throw new BadRequestException('Studentul nu are o adresă de email.');
    if (student.email_confirmat_la) throw new ConflictException(`Adresa ${student.email} este deja confirmată.`);

    // 1. salvarea in baza de date (o tranzactie scurta, fara apeluri in retea)
    const token = newToken();
    await this.prisma.$transaction([
      this.prisma.confirmari_email.deleteMany({ where: { pk_student: studentId, folosit_la: null } }),
      this.prisma.confirmari_email.create({
        data: { pk_student: studentId, email: student.email, token_hash: hashToken(token), expira_la: expiresAt() },
      }),
    ]);

    // 2. abia apoi, apelul serviciului web; un esec nu anuleaza ce s-a salvat
    const link = `${this.config.get('APP_URL', { infer: true })}/confirmare-email?token=${token}`;
    const name = `${student.prenume_student} ${student.nume_student}`;
    try {
      await this.mail.send(confirmationMessage(student.email, name, link));
    } catch (error) {
      // 503: problema este la serviciul de mail, nu in cererea clientului
      if (error instanceof MailDeliveryError) throw new ServiceUnavailableException(error.message);
      throw error;
    }
    return { email: student.email };
  }

  // Confirma adresa cu tokenul din link. Un token se poate folosi o singura data.
  async confirm(token: string): Promise<{ email: string }> {
    const link = await this.prisma.confirmari_email.findUnique({
      where: { token_hash: hashToken(token) },
      include: { studenti: true },
    });
    if (!link) throw new BadRequestException('Linkul de confirmare nu este valid.');
    if (link.folosit_la) throw new ConflictException('Linkul a fost deja folosit: adresa este confirmată.');
    if (link.expira_la < new Date()) {
      throw new GoneException('Linkul a expirat. Cereți secretariatului un mail nou de confirmare.');
    }
    if (link.studenti.email !== link.email) {
      throw new BadRequestException('Adresa de email a studentului s-a schimbat după trimiterea linkului.');
    }

    const now = new Date();
    await this.prisma.$transaction(async (tx) => {
      // "where folosit_la: null": daca doua cereri vin deodata, doar una gaseste linkul nefolosit
      const used = await tx.confirmari_email.updateMany({
        where: { pk_confirmare: link.pk_confirmare, folosit_la: null },
        data: { folosit_la: now },
      });
      if (used.count === 0) throw new ConflictException('Linkul a fost deja folosit: adresa este confirmată.');
      await tx.studenti.update({ where: { pk_student: link.pk_student }, data: { email_confirmat_la: now } });
    });
    return { email: link.email };
  }
}
