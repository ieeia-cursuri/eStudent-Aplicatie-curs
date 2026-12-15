import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';

// Mesajele pentru constrangerile din baza-si-teste/sql/01_schema.sql, dupa numele lor.
// O constrangere care nu este aici primeste un mesaj general.
const CONSTRAINT_MESSAGES: Record<string, string> = {
  uk_studenti_matricol: 'Există deja un student cu acest număr matricol',
  uk_studenti_email: 'Există deja un student cu această adresă de email',
  fk_stud_grupe_stud: 'Studentul este înscris într-o grupă și nu poate fi șters',
  fk_utilizatori_stud: 'Studentul are un cont de utilizator și nu poate fi șters',
  // capitolul 8: inscrierile
  uk_stud_grupe_an: 'Unul dintre studenți este deja înscris în acest an universitar; nu s-a înscris niciunul',
};

// Filtru de exceptii: prinde erorile cunoscute ale Prisma (constrangeri incalcate in baza
// de date) si le transforma in raspunsuri HTTP clare, in locul lui 500 Internal Server Error.
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, message } = translate(error);
    // aceeasi forma ca raspunsurile de eroare ale NestJS: { message, error, statusCode }
    response.status(status).json({ message, error: errorName(status), statusCode: status });
  }
}

// Codul erorii Prisma -> codul HTTP si mesajul
function translate(error: Prisma.PrismaClientKnownRequestError): { status: number; message: string } {
  const constraint = constraintName(error);
  const known = constraint ? CONSTRAINT_MESSAGES[constraint] : undefined;
  switch (error.code) {
    case 'P2002': // UNIQUE: valoarea exista deja
      return { status: HttpStatus.CONFLICT, message: known ?? 'Valoarea există deja' };
    case 'P2003': // FOREIGN KEY: linia este folosita in alta tabela (sau trimite spre o linie inexistenta)
      return { status: HttpStatus.CONFLICT, message: known ?? 'Datele sunt legate de alte înregistrări' };
    case 'P2025': // linia cautata nu exista
      return { status: HttpStatus.NOT_FOUND, message: 'Înregistrarea nu există' };
    default:
      return { status: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Eroare la baza de date' };
  }
}

// Numele constrangerii incalcate. Prisma 7, cu adaptorul pg, il pune in
// meta.driverAdapterError.cause.constraint.index; ?. evita eroarea daca lipseste ceva.
function constraintName(error: Prisma.PrismaClientKnownRequestError): string | undefined {
  const adapterError = error.meta?.driverAdapterError as
    { cause?: { constraint?: { index?: string } } } | undefined;
  return adapterError?.cause?.constraint?.index;
}

function errorName(status: number): string {
  if (status === HttpStatus.CONFLICT) return 'Conflict';
  if (status === HttpStatus.NOT_FOUND) return 'Not Found';
  return 'Internal Server Error';
}
