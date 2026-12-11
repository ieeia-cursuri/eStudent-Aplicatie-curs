import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Response } from 'express';
import { Observable, tap } from 'rxjs';
import type { AuthRequest } from '../auth/auth.guard.js';

// Capitolul 12: un interceptor propriu, care scrie in consola fiecare cerere:
//   GET /api/studenti?pagina=2 200 14ms secretariat
// Un interceptor "inveleste" metoda controlerului: are cod INAINTE de ea (aici: ora de start)
// si DUPA ea (aici: durata si codul raspunsului). next.handle() ruleaza metoda si intoarce
// un Observable (RxJS) cu rezultatul ei; tap() se uita la rezultat fara sa-l schimbe.
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuthRequest>();
    const start = Date.now();
    const write = (status: number) => {
      const user = request.user?.nume_utilizator ?? '-';
      this.logger.log(`${request.method} ${request.originalUrl} ${status} ${Date.now() - start}ms ${user}`);
    };
    return next.handle().pipe(
      tap({
        next: () => write(http.getResponse<Response>().statusCode),
        // o exceptie aruncata in metoda: codul ei (404, 409...) sau 500 pentru o eroare neprevazuta
        error: (error: unknown) => write(error instanceof HttpException ? error.getStatus() : 500),
      }),
    );
  }
}
