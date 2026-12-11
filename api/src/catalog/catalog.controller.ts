import { Body, Controller, Get, ParseIntPipe, Put, Query, StreamableFile } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles.decorator.js';
import { CatalogService } from './catalog.service.js';
import { SaveGradesDto } from './dto/save-grades.dto.js';

@ApiTags('catalog')
// capitolul 10: secretariatul si profesorii vad catalogul; doar profesorii dau note
@Roles('secretariat', 'profesor')
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  // GET /api/discipline?grupa=1: disciplinele care se studiaza in grupa
  @Get('discipline')
  findDisciplines(@Query('grupa', ParseIntPipe) groupId: number) {
    return this.catalog.findDisciplines(groupId);
  }

  // GET /api/catalog?grupa=1&disciplina=1&an=1
  @Get('catalog')
  findCatalog(
    @Query('grupa', ParseIntPipe) groupId: number,
    @Query('disciplina', ParseIntPipe) disciplineId: number,
    @Query('an', ParseIntPipe) yearId: number,
  ) {
    return this.catalog.findCatalog(groupId, disciplineId, yearId);
  }

  // Capitolul 12: GET /api/catalog/export?grupa=5&disciplina=2&an=2 -> fisierul CSV.
  // StreamableFile trimite octetii ca atare (nu ca JSON) si pune antetele:
  //   Content-Type        - ce fel de fisier este;
  //   Content-Disposition - attachment = browserul il descarca, cu numele dat.
  // BOM-ul (\uFEFF) de la inceput ii spune lui Excel ca textul este UTF-8 (diacriticele).
  @Get('catalog/export')
  async exportCatalog(
    @Query('grupa', ParseIntPipe) groupId: number,
    @Query('disciplina', ParseIntPipe) disciplineId: number,
    @Query('an', ParseIntPipe) yearId: number,
  ): Promise<StreamableFile> {
    const { fileName, csv } = await this.catalog.exportCatalog(groupId, disciplineId, yearId);
    return new StreamableFile(Buffer.from('\uFEFF' + csv, 'utf8'), {
      type: 'text/csv; charset=utf-8',
      disposition: `attachment; filename="${fileName}"`,
    });
  }

  // PUT /api/catalog: salveaza notele (PUT = aceeasi cerere repetata da acelasi rezultat)
  @Roles('profesor')
  @Put('catalog')
  saveGrades(@Body() dto: SaveGradesDto) {
    return this.catalog.saveGrades(dto);
  }
}
