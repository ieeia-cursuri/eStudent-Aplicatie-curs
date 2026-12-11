import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './environment.js';

const VALID = {
  DATABASE_URL: 'postgresql://estudent_app:parola@localhost:5440/estudent',
  JWT_SECRET: 'x'.repeat(32),
};

describe('validateEnvironment', () => {
  it('intoarce configurarea, cu PORT transformat in numar sau 3000 implicit', () => {
    expect(validateEnvironment({ ...VALID, PORT: '3100', PATH: '/usr/bin' })).toEqual({ ...VALID, PORT: 3100 });
    expect(validateEnvironment(VALID).PORT).toBe(3000);
  });

  it('configurarea nu se poate modifica dupa pornire', () => {
    const config = validateEnvironment(VALID);
    expect(Object.isFrozen(config)).toBe(true);
  });

  it('opreste pornirea cu toate problemele deodata', () => {
    expect(() => validateEnvironment({ DATABASE_URL: 'mysql://x', JWT_SECRET: 'scurt', PORT: 'abc' })).toThrow(
      [
        'Configurarea serverului nu este validă (vezi .env.example):',
        ' - DATABASE_URL trebuie să înceapă cu postgresql://',
        ' - JWT_SECRET are cel puțin 32 de caractere',
        ' - PORT trebuie să fie un număr întreg',
      ].join('\n'),
    );
    expect(() => validateEnvironment({})).toThrow(/DATABASE_URL lipsește\n - JWT_SECRET lipsește$/);
  });
});
