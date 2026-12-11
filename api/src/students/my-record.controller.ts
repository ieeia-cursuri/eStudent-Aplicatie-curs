import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles } from '../auth/roles.decorator.js';
import { StudentsService } from './students.service.js';

// "Situatia mea": studentul autentificat isi vede propria fisa (capitolul 10)
@ApiTags('studenti')
@Controller('situatia-mea')
export class MyRecordController {
  constructor(private readonly students: StudentsService) {}

  // GET /api/situatia-mea: fisa studentului legat de contul autentificat.
  // Cheia studentului vine din cont, nu din adresa: un student nu poate cere fisa altuia.
  @Roles('student')
  @Get()
  findMine(@CurrentUser() user: AuthUser) {
    // pentru rolul student, pk_student exista mereu (constrangerea ck_utilizatori_student)
    return this.students.findOne(user.pk_student!);
  }
}
