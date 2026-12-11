import { CallHandler, ExecutionContext, Logger, NotFoundException } from '@nestjs/common';
import { lastValueFrom, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LoggingInterceptor } from './logging.interceptor.js';

// un context de executie fals: doar cererea si raspunsul de care are nevoie interceptorul
function fakeContext(statusCode: number): ExecutionContext {
  const request = { method: 'GET', originalUrl: '/api/studenti/7', user: { nume_utilizator: 'secretariat' } };
  return {
    switchToHttp: () => ({ getRequest: () => request, getResponse: () => ({ statusCode }) }),
  } as unknown as ExecutionContext;
}

describe('LoggingInterceptor', () => {
  afterEach(() => vi.restoreAllMocks());

  it('scrie metoda, adresa, codul raspunsului si utilizatorul, fara sa schimbe rezultatul', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const next: CallHandler = { handle: () => of({ pk_student: 7 }) };
    const result = await lastValueFrom(new LoggingInterceptor().intercept(fakeContext(200), next));
    expect(result).toEqual({ pk_student: 7 });
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/^GET \/api\/studenti\/7 200 \d+ms secretariat$/));
  });

  it('pentru o exceptie scrie codul ei, apoi o lasa sa mearga mai departe', async () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const next: CallHandler = { handle: () => throwError(() => new NotFoundException()) };
    await expect(lastValueFrom(new LoggingInterceptor().intercept(fakeContext(200), next))).rejects.toThrow(
      NotFoundException,
    );
    expect(log).toHaveBeenCalledWith(expect.stringContaining(' 404 '));
  });
});
