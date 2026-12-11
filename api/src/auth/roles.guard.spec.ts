import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUser } from './auth-user.js';
import { Roles } from './roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

// O clasa de proba, cu reguli pe controler si pe metode, ca in aplicatie
@Roles('secretariat', 'profesor')
class SampleController {
  read() {}
  @Roles('secretariat')
  write() {}
}

// Contextul unei cereri catre metoda "handler", trimisa de un utilizator cu rolul dat
function contextFor(handler: () => void, rol: AuthUser['rol']): ExecutionContext {
  const user = { rol } as AuthUser;
  return {
    getHandler: () => handler,
    getClass: () => SampleController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  // Reflector-ul adevarat: citeste metadatele puse de @Roles pe clasa si pe metode
  const guard = new RolesGuard(new Reflector());
  const { read, write } = SampleController.prototype;

  it('regula controlerului: secretariatul si profesorul pot citi', () => {
    expect(guard.canActivate(contextFor(read, 'secretariat'))).toBe(true);
    expect(guard.canActivate(contextFor(read, 'profesor'))).toBe(true);
    expect(() => guard.canActivate(contextFor(read, 'student'))).toThrow(ForbiddenException);
  });

  it('regula metodei o inlocuieste pe a controlerului', () => {
    expect(guard.canActivate(contextFor(write, 'secretariat'))).toBe(true);
    expect(() => guard.canActivate(contextFor(write, 'profesor'))).toThrow(ForbiddenException);
  });
});
