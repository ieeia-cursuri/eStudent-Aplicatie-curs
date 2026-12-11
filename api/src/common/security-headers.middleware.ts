import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

// Capitolul 14: un middleware ruleaza pentru fiecare cerere, INAINTEA gardilor, interceptoarelor
// si pipe-urilor (vezi diagrama din capitolul 12). Aici pune antetele de securitate pe orice
// raspuns al API-ului, chiar si pe un 401 dat de garda.
@Injectable()
export class SecurityHeadersMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    // browserul nu "ghiceste" alt tip de continut decat cel din Content-Type
    res.setHeader('X-Content-Type-Options', 'nosniff');
    // raspunsurile nu se pot afisa in interiorul altei pagini (<iframe>): impotriva clickjacking
    res.setHeader('X-Frame-Options', 'DENY');
    // adresa paginii de unde vine cererea nu se trimite mai departe altor site-uri
    res.setHeader('Referrer-Policy', 'no-referrer');
    // notele si datele personale nu se pastreaza in cache-ul browserului sau al unui proxy
    res.setHeader('Cache-Control', 'no-store');
    // nu spunem cu ce program este facut serverul ("X-Powered-By: Express")
    res.removeHeader('X-Powered-By');
    next(); // fara next(), cererea ar ramane blocata aici
  }
}
