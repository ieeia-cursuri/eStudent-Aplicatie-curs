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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { readStudentsCsv } from './student-import.js';
import { StudentsService } from './students.service.js';

// cel mult atatea linii pe pagina, ca un client sa nu poata cere toata baza deodata
const MAX_PER_PAGE = 50;
// capitolul 12: cel mult 1 MB pentru fisierul importat (500 de linii au ~50 KB)
const MAX_IMPORT_BYTES = 1024 * 1024;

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
  ) {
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

  // Capitolul 12: POST /api/studenti/import, cu fisierul CSV trimis ca formular (multipart/form-data).
  // FileInterceptor('fisier') este un interceptor: ruleaza INAINTEA metodei, citeste fisierul
  // din campul de formular "fisier" (cu biblioteca multer) si il pune la dispozitia lui @UploadedFile().
  // limits.fileSize: un fisier mai mare este respins cu 413 Payload Too Large.
  @Roles('secretariat')
  @Post('import')
  @UseInterceptors(FileInterceptor('fisier', { limits: { fileSize: MAX_IMPORT_BYTES } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { fisier: { type: 'string', format: 'binary' } } } })
  async importStudents(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException('Alegeți un fișier CSV');
    if (!file.originalname.toLowerCase().endsWith('.csv')) {
      throw new BadRequestException('Fișierul trebuie să aibă extensia .csv');
    }
    // file.buffer: octetii fisierului (un Buffer). Ii transformam in text UTF-8;
    // fatal: true = eroare daca octetii nu sunt UTF-8 valid (de ex. un CSV salvat ca ANSI).
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(file.buffer);
    } catch {
      throw new BadRequestException('Salvați fișierul cu codificarea UTF-8 (în Excel: CSV UTF-8)');
    }
    const { students, errors } = await readStudentsCsv(text);
    // daca o singura linie are o greseala, nu se adauga nimeni: utilizatorul corecteaza si reincearca
    if (errors.length > 0) throw new BadRequestException(errors);
    return this.students.createMany(students);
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
