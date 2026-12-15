import { Body, Controller, Get, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator.js';
import { EnrolStudentsDto } from './dto/enrol-students.dto.js';
import { EnrolmentsService } from './enrolments.service.js';

@ApiTags('inscrieri')
@Roles('secretariat') // capitolul 10: inscrierile sunt treaba secretariatului
@Controller('inscrieri')
export class EnrolmentsController {
  constructor(private readonly enrolments: EnrolmentsService) {}

  // GET /api/inscrieri?grupa=1&an=3: studentii inscrisi in grupa, in anul universitar dat
  @Get()
  findByGroup(@Query('grupa', ParseIntPipe) groupId: number, @Query('an', ParseIntPipe) yearId: number) {
    return this.enrolments.findByGroup(groupId, yearId);
  }

  // GET /api/inscrieri/candidati?an=3: studentii care nu sunt inca inscrisi in anul dat
  @Get('candidati')
  findCandidates(@Query('an', ParseIntPipe) yearId: number) {
    return this.enrolments.findCandidates(yearId);
  }

  // POST /api/inscrieri: inscrie o lista de studenti (toti sau niciunul)
  @Post()
  enrol(@Body() dto: EnrolStudentsDto) {
    return this.enrolments.enrol(dto);
  }
}
