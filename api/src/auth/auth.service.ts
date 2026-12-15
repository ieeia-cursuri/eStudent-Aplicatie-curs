import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser, Session } from '@estudent/shared';
import type { TokenPayload } from './auth-user.js';
import { isRole } from './role.js';

// Un hash bcrypt al unei parole pe care nu o stie nimeni. Il folosim cand utilizatorul nu exista,
// ca raspunsul sa dureze la fel de mult ca pentru o parola gresita (vezi signIn).
const DUMMY_HASH = bcrypt.hashSync(randomUUID(), 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  // Verifica numele si parola; daca sunt corecte, intoarce un token semnat si utilizatorul.
  async signIn(username: string, password: string): Promise<Session> {
    const user = await this.prisma.utilizatori.findUnique({ where: { nume_utilizator: username } });
    // comparam parola si cand utilizatorul nu exista (cu DUMMY_HASH): altfel raspunsul ar veni
    // mai repede pentru un nume necunoscut si s-ar putea afla ce nume de utilizator exista
    const ok = await bcrypt.compare(password, user?.parola_hash ?? DUMMY_HASH);
    if (!user || !ok) {
      // acelasi mesaj in ambele cazuri, din acelasi motiv
      throw new UnauthorizedException('Nume de utilizator sau parolă greșită');
    }
    const payload: TokenPayload = { sub: user.pk_utilizator, nume_utilizator: user.nume_utilizator };
    return { token: await this.jwt.signAsync(payload), utilizator: toAuthUser(user) };
  }

  // Utilizatorul cu cheia din token, citit din baza de date la fiecare cerere:
  // un utilizator sters (sau cu alt rol) nu mai poate folosi un token vechi.
  async findUser(id: number): Promise<AuthUser | null> {
    const user = await this.prisma.utilizatori.findUnique({ where: { pk_utilizator: id } });
    return user ? toAuthUser(user) : null;
  }
}

// doar campurile publice; hash-ul parolei nu paraseste serviciul
function toAuthUser(u: Omit<AuthUser, 'rol'> & { rol: string; parola_hash: string }): AuthUser {
  // baza de date garanteaza rolul (ck_utilizatori_rol); verificam totusi, ca tipul sa fie Role
  if (!isRole(u.rol)) throw new Error(`Rol necunoscut: ${u.rol}`);
  return {
    pk_utilizator: u.pk_utilizator,
    nume_utilizator: u.nume_utilizator,
    nume_complet: u.nume_complet,
    rol: u.rol,
    pk_student: u.pk_student,
  };
}
