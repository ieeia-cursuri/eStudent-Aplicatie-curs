import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { RolesGuard } from './roles.guard.js';

// Cheia secreta cu care se semneaza tokenurile, din variabila JWT_SECRET (.env).
// Algoritmul HS256 cere cel putin 32 de octeti; o cheie scurta se ghiceste mai usor.
function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('JWT_SECRET lipseste sau are mai putin de 32 de caractere (vezi .env.example)');
  }
  return secret;
}

@Module({
  imports: [
    // registerAsync: optiunile se calculeaza la pornirea aplicatiei, dupa citirea .env
    JwtModule.registerAsync({
      useFactory: () => ({ secret: jwtSecret(), signOptions: { expiresIn: '8h' } }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    // APP_GUARD: garda devine globala, pentru toate rutele tuturor modulelor
    { provide: APP_GUARD, useClass: AuthGuard },
    // a doua garda globala (capitolul 10): rolurile. Gardile ruleaza in ordinea inregistrarii.
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
