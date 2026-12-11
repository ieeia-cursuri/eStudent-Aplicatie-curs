import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService.signIn', () => {
  let service: AuthService;
  const prisma = { utilizatori: { findUnique: vi.fn() } };
  const jwt = { signAsync: vi.fn() };
  // hash-ul parolei "corecta", calculat cu cost mic: testul ramane rapid
  const hash = bcrypt.hashSync('corecta', 4);
  const user = {
    pk_utilizator: 1,
    nume_utilizator: 'secretariat',
    parola_hash: hash,
    nume_complet: 'Secretariatul facultății',
    rol: 'secretariat',
    pk_student: null,
  };

  beforeEach(async () => {
    vi.restoreAllMocks();
    vi.resetAllMocks();
    jwt.signAsync.mockResolvedValue('tokenul');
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
    prisma.utilizatori.findUnique.mockResolvedValue(user);
    const r = await service.signIn('secretariat', 'corecta');
    expect(r.token).toBe('tokenul');
    expect(r.utilizator).not.toHaveProperty('parola_hash');
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 1, nume_utilizator: 'secretariat' });
  });

  it('parola gresita: 401, fara token', async () => {
    prisma.utilizatori.findUnique.mockResolvedValue(user);
    await expect(service.signIn('secretariat', 'gresita')).rejects.toThrow(UnauthorizedException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('utilizator necunoscut: parola se compara totusi (cu un hash fals), acelasi mesaj', async () => {
    prisma.utilizatori.findUnique.mockResolvedValue(null);
    const compare = vi.spyOn(bcrypt, 'compare');
    await expect(service.signIn('nimeni', 'oricare')).rejects.toThrow(
      'Nume de utilizator sau parolă greșită',
    );
    expect(compare).toHaveBeenCalledTimes(1);
  });
});
