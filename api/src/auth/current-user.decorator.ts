import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthRequest } from './auth.guard.js';
import type { AuthUser } from '@estudent/shared';

// @CurrentUser(): un parametru al metodei primeste utilizatorul autentificat (pus de AuthGuard
// in request.user). Metoda nu mai are nevoie de tot obiectul cererii (@Req).
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser =>
    context.switchToHttp().getRequest<AuthRequest>().user,
);
