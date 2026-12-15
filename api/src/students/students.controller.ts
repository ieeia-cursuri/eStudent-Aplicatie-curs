import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Logger,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Page, StudentRow } from '@estudent/shared';
import { Roles } from '../auth/roles.decorator.js';
import { EmailConfirmationService } from '../email-confirmation/email-confirmation.service.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { StudentsService } from './students.service.js';

// cel mult atatea linii pe pagina, ca un client sa nu poata cere toata baza deodata
const MAX_PER_PAGE = 50;

@ApiTags('studenti') // grupa rutelor in documentatia /api/docs
// capitolul 10: secretariatul si profesorii vad studentii; doar secretariatul ii modifica
@Roles('secretariat', 'profesor')
@Controller('studenti')
export class StudentsController {
  private readonly logger = new Logger(StudentsController.name);

  constructor(
    private readonly students: StudentsService,
    private readonly confirmations: EmailConfirmationService,
  ) {}

  // GET /api/studenti?cautare=bur&pagina=1&pe_pagina=10
  // Pipe-urile transforma si verifica parametrii inainte sa ajunga in metoda:
  //   DefaultValuePipe - valoarea implicita, daca parametrul lipseste;
  //   ParseIntPipe     - textul din adresa devine numar; "abc" da 400 Bad Request.
  @Get()
  findAll(
    @Query('cautare', new DefaultValuePipe('')) search: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('pe_pagina', new DefaultValuePipe(10), ParseIntPipe) perPage: number,
  ): Promise<Page<StudentRow>> {
    if (page < 1 || perPage < 1 || perPage > MAX_PER_PAGE) {
      throw new BadRequestException(`pagina >= 1 si pe_pagina intre 1 si ${MAX_PER_PAGE}`);
    }
    return this.students.findAll(search.trim(), page, perPage);
  }

  // GET /api/studenti/7: ":id" este un parametru de ruta, o parte variabila a caii
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.students.findOne(id);
  }

  // POST /api/studenti: corpul cererii (JSON) devine un CreateStudentDto verificat.
  // Raspunsul implicit pentru POST este 201 Created, cu studentul creat.
  // Capitolul 12: dupa salvare, mailul de confirmare a adresei de email.
  @Roles('secretariat')
  @Post()
  async create(@Body() dto: CreateStudentDto) {
    const student = await this.students.create(dto);
    await this.sendConfirmation(student);
    return student;
  }

  // PATCH /api/studenti/7: modificarea partiala (doar campurile trimise)
  @Roles('secretariat')
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStudentDto) {
    const { student, emailChanged } = await this.students.update(id, dto);
    if (emailChanged) await this.sendConfirmation(student);
    return student;
  }

  // DELETE /api/studenti/7: raspunsul 204 No Content (fara corp) inseamna "sters"
  @Roles('secretariat')
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.students.remove(id);
  }

  // Trimite mailul de confirmare DUPA ce studentul a fost salvat, in afara tranzactiei.
  // Daca serviciul de mail nu raspunde, studentul ramane salvat: secretariatul poate
  // retrimite mailul de pe fisa (POST /api/studenti/:id/confirmare-email).
  private async sendConfirmation(student: { pk_student: number; email: string | null }): Promise<void> {
    if (!student.email) return;
    try {
      await this.confirmations.sendLink(student.pk_student);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Mailul de confirmare pentru studentul ${student.pk_student} nu a fost trimis: ${reason}`);
    }
  }
}
