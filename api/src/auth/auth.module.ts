import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule } from '@nestjs/throttler';
import type { AppConfig } from '../config/environment.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { RolesGuard } from './roles.guard.js';

@Module({
  imports: [
    // capitolul 14: limita de cereri folosita de SignInThrottlerGuard: 5 cereri intr-un minut (60 000 ms).
    // ResendThrottlerGuard (capitolul 12, "Retrimite mailul") isi da limita ei, cu @Throttle.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 5 }],
      errorMessage: 'Prea multe încercări de autentificare. Încercați din nou peste un minut.',
    }),
    // registerAsync: optiunile se calculeaza la pornirea aplicatiei.
    // Capitolul 13: cheia JWT_SECRET vine din ConfigService (verificata la pornire: cel putin
    // 32 de caractere, cum cere algoritmul HS256); inject spune ce primeste useFactory.
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => ({
        secret: config.get('JWT_SECRET', { infer: true }),
        signOptions: { expiresIn: '8h' },
      }),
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
