import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Page, StudentRow } from '@estudent/shared';
import { Roles } from '../auth/roles.decorator.js';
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
  constructor(private readonly students: StudentsService) {}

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
  @Roles('secretariat')
  @Post()
  create(@Body() dto: CreateStudentDto) {
    return this.students.create(dto);
  }

  // PATCH /api/studenti/7: modificarea partiala (doar campurile trimise)
  @Roles('secretariat')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStudentDto) {
    return this.students.update(id, dto);
  }

  // DELETE /api/studenti/7: raspunsul 204 No Content (fara corp) inseamna "sters"
  @Roles('secretariat')
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.students.remove(id);
  }
}
