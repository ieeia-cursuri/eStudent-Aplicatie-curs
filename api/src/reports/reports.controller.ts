import { Controller, Get, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator.js';
import { ReportsService } from './reports.service.js';

@ApiTags('rapoarte')
@Roles('secretariat', 'profesor')
@Controller('rapoarte')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  // GET /api/rapoarte/distributia-notelor?an=2
  @Get('distributia-notelor')
  gradeDistribution(@Query('an', ParseIntPipe) yearId: number) {
    return this.reports.gradeDistribution(yearId);
  }

  // GET /api/rapoarte/grupe?an=2
  @Get('grupe')
  groupResults(@Query('an', ParseIntPipe) yearId: number) {
    return this.reports.groupResults(yearId);
  }
}
