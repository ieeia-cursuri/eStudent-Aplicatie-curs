import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

// Test unitar pentru un serviciu Nest: AuthService primeste prin constructor PrismaService si
// JwtService. In test le inlocuim cu obiecte simulate (mock), deci testul nu are nevoie de baza de date.
describe('AuthService.signIn', () => {
  // mock-urile: doar metodele pe care le foloseste serviciul; vi.fn() tine minte cum a fost apelata
  const prisma = { utilizatori: { findUnique: vi.fn() } };
  const jwt = { signAsync: vi.fn() };
  // un utilizator ca cel din baza de date, cu hash-ul parolei "corecta" (cost mic: testul ramane rapid)
  const user = {
    pk_utilizator: 1,
    nume_utilizator: 'secretariat',
    parola_hash: bcrypt.hashSync('corecta', 4),
    nume_complet: 'Secretariatul facultății',
    rol: 'secretariat',
    pk_student: null,
  };
  let service: AuthService;

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.utilizatori.findUnique.mockResolvedValue(user); // "baza de date" gaseste utilizatorul
    jwt.signAsync.mockResolvedValue('tokenul');
    // un modul Nest doar pentru test: serviciul real, dependentele inlocuite (useValue)
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('parola corecta: tokenul si utilizatorul, fara hash-ul parolei', async () => {
    const session = await service.signIn('secretariat', 'corecta');
    expect(session.token).toBe('tokenul');
    expect(session.utilizator).not.toHaveProperty('parola_hash');
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 1, nume_utilizator: 'secretariat' });
  });

  it('parola gresita: 401 si niciun token', async () => {
    await expect(service.signIn('secretariat', 'gresita')).rejects.toThrow(UnauthorizedException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });
});
