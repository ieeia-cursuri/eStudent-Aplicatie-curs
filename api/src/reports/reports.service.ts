import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { PASS_GRADE, fullDistribution, type GradeCount } from './grade-scale.js';

// Rezultatele unei grupe intr-un an universitar (o linie din raportul pe grupe)
export interface GroupReport {
  pk_grupa: number;
  cod_grupa: string;
  studenti: number; // studentii inscrisi
  promovati: number; // au note si toate sunt cel putin 5
  media: number | null; // media tuturor notelor grupei; null daca nu are note
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  // Cate note de fiecare valoare (1..10) s-au dat in anul universitar ales.
  // groupBy: Prisma genereaza SELECT nota, count(*) ... GROUP BY nota
  async gradeDistribution(yearId: number) {
    await this.checkYear(yearId);
    const groups = await this.prisma.note.groupBy({
      by: ['nota'],
      where: { studenti_grupe: { pk_an_universitar: yearId } },
      _count: { _all: true },
    });
    const counts = groups.map((g): GradeCount => [g.nota, g._count._all]);
    return fullDistribution(counts);
  }

  // Media si promovabilitatea fiecarei grupe intr-un an universitar.
  // Interogarea are doua niveluri de grupare (pe student, apoi pe grupa), greu de scris cu
  // metodele Prisma, deci o scriem in SQL. $queryRaw cu `...` (template literal etichetat):
  // ${yearId} si ${PASS_GRADE} devin PARAMETRI ($1, $2), nu text lipit in comanda SQL.
  async groupResults(yearId: number): Promise<GroupReport[]> {
    await this.checkYear(yearId);
    return this.prisma.$queryRaw<GroupReport[]>`
      WITH pe_student AS (
        SELECT sg.pk_grupa, sg.pk_student,
               count(n.pk_nota) AS note, coalesce(sum(n.nota), 0) AS suma, min(n.nota) AS minima
        FROM studenti_grupe sg
        LEFT JOIN note n ON n.pk_student_grupa = sg.pk_student_grupa
        WHERE sg.pk_an_universitar = ${yearId}
        GROUP BY sg.pk_grupa, sg.pk_student
      )
      SELECT g.pk_grupa, g.cod_grupa,
             count(*)::int AS studenti,
             count(*) FILTER (WHERE p.note > 0 AND p.minima >= ${PASS_GRADE})::int AS promovati,
             round(sum(p.suma)::numeric / nullif(sum(p.note), 0), 2)::float8 AS media
      FROM pe_student p
      JOIN grupe g ON g.pk_grupa = p.pk_grupa
      GROUP BY g.pk_grupa, g.cod_grupa
      ORDER BY g.cod_grupa`;
  }

  private async checkYear(yearId: number): Promise<void> {
    const year = await this.prisma.ani_universitari.findUnique({ where: { pk_an_universitar: yearId } });
    if (!year) throw new NotFoundException(`Anul universitar ${yearId} nu exista`);
  }
}
