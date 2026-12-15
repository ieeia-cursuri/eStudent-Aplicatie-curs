import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthRequest } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { SignInDto } from './dto/sign-in.dto.js';
import { Public } from './public.decorator.js';

@ApiTags('autentificare')
@Controller('autentificare')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // POST /api/autentificare: numele si parola -> token. Nu creeaza nimic, deci 200, nu 201.
  @Public()
  @Post()
  @HttpCode(200)
  signIn(@Body() dto: SignInDto) {
    return this.auth.signIn(dto.nume_utilizator, dto.parola);
  }

  // GET /api/autentificare/eu: utilizatorul caruia ii apartine tokenul
  @Get('eu')
  me(@Req() request: AuthRequest) {
    return request.user;
  }
}
