import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthRequest } from './auth.guard.js';
import type { Role } from './role.js';
import { ROLES_KEY } from './roles.decorator.js';

// A doua garda globala: ruleaza dupa AuthGuard, deci utilizatorul este deja cunoscut.
// 401 = nu stim cine esti (AuthGuard); 403 = stim cine esti, dar nu ai voie (RolesGuard).
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // regula metodei, daca exista, altfel regula controlerului
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) return true; // fara @Roles: orice utilizator autentificat

    const { user } = context.switchToHttp().getRequest<AuthRequest>();
    if (!user || !roles.includes(user.rol)) {
      throw new ForbiddenException('Nu aveți dreptul să faceți această operație');
    }
    return true;
  }
}
