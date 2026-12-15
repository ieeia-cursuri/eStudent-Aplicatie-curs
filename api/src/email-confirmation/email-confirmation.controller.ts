import { Body, Controller, HttpCode, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { EmailConfirmation } from '@estudent/shared';
import { Public } from '../auth/public.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { ConfirmEmailDto } from './dto/confirm-email.dto.js';
import { EmailConfirmationService } from './email-confirmation.service.js';
import { ResendThrottlerGuard } from './resend-throttler.guard.js';

@ApiTags('confirmare-email')
@Controller()
export class EmailConfirmationController {
  constructor(private readonly confirmations: EmailConfirmationService) {}

  // POST /api/studenti/7/confirmare-email: butonul "Retrimite mailul" de pe fisa studentului
  // capitolul 14: cel mult 3 mailuri pentru acelasi student in 15 minute; apoi 429.
  // @Throttle schimba, doar pentru aceasta ruta, limita din ThrottlerModule (5 pe minut).
  @Roles('secretariat')
  @UseGuards(ResendThrottlerGuard)
  @Throttle({ default: { limit: 3, ttl: 15 * 60_000 } })
  @Post('studenti/:id/confirmare-email')
  @HttpCode(200)
  async resend(@Param('id', ParseIntPipe) id: number): Promise<EmailConfirmation> {
    const { email } = await this.confirmations.sendLink(id);
    return { email, mesaj: `Mailul de confirmare a fost trimis la ${email}.` };
  }

  // POST /api/confirmare-email { "token": "..." }: pagina deschisa din linkul primit pe mail.
  // Publica: studentul poate deschide linkul fara sa fie autentificat in aplicatie.
  @Public()
  @Post('confirmare-email')
  @HttpCode(200)
  async confirm(@Body() dto: ConfirmEmailDto): Promise<EmailConfirmation> {
    const { email } = await this.confirmations.confirm(dto.token);
    return { email, mesaj: `Adresa ${email} a fost confirmată. Mulțumim!` };
  }
}
