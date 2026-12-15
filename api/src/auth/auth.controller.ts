import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@estudent/shared';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './current-user.decorator.js';
import { SignInDto } from './dto/sign-in.dto.js';
import { Public } from './public.decorator.js';
import { SignInThrottlerGuard } from './sign-in-throttler.guard.js';

@ApiTags('autentificare')
@Controller('autentificare')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // POST /api/autentificare: numele si parola -> token. Nu creeaza nimic, deci 200, nu 201.
  // capitolul 14: cel mult 5 incercari pe minut pentru acelasi cont, de la aceeasi adresa; apoi 429
  @Public()
  @UseGuards(SignInThrottlerGuard)
  @Post()
  @HttpCode(200)
  signIn(@Body() dto: SignInDto) {
    return this.auth.signIn(dto.nume_utilizator, dto.parola);
  }

  // GET /api/autentificare/eu: utilizatorul caruia ii apartine tokenul
  @Get('eu')
  // @CurrentUser() (capitolul 10) inlocuieste @Req() request si request.user
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
