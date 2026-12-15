import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthUser } from '@estudent/shared';
import type { TokenPayload } from './auth-user.js';
import { AuthService } from './auth.service.js';
import { IS_PUBLIC } from './public.decorator.js';

// Cererea, dupa ce garda a gasit utilizatorul
export type AuthRequest = Request & { user: AuthUser };

// Garda globala: ruleaza inaintea fiecarei rute si decide daca cererea poate continua.
// Ruta trece daca este marcata @Public() sau daca cererea are un token valid
// (antetul "Authorization: Bearer <token>") al unui utilizator care exista.
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // @Public() poate sta pe metoda sau pe tot controlerul
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthRequest>();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) throw new UnauthorizedException('Autentificați-vă');

    let payload: TokenPayload;
    try {
      // verifica semnatura si data expirarii; un token modificat sau expirat arunca o eroare
      payload = await this.jwt.verifyAsync<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Sesiunea a expirat sau nu este validă; autentificați-vă din nou');
    }
    const user = await this.auth.findUser(payload.sub);
    if (!user) throw new UnauthorizedException('Utilizatorul nu mai există');
    request.user = user; // rutele il gasesc in request.user
    return true;
  }
}
