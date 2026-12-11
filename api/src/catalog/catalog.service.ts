import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SaveGradesDto } from './dto/save-grades.dto.js';
import { toCsv } from '../common/csv.js';
import { planGradeChanges } from './grade-changes.js';

// Catalogul: regulile de business pentru introducerea notelor.
// Controlerul doar primeste cererile; deciziile (ce este permis, ce se scrie) sunt aici.
@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  // Disciplinele care se studiaza in grupa: aceeasi specializare si acelasi an de studiu
  async findDisciplines(groupId: number) {
    const group = await this.findGroup(groupId);
    return this.prisma.discipline.findMany({
      where: { pk_specializare: group.pk_specializare, pk_an_studiu: group.pk_an_studiu },
      orderBy: [{ semestru: 'asc' }, { denumire_disciplina: 'asc' }],
    });
  }

  // Catalogul unei grupe la o disciplina, intr-un an universitar: studentii si notele lor
  async findCatalog(groupId: number, disciplineId: number, yearId: number) {
    const { group, discipline } = await this.checkDiscipline(groupId, disciplineId);
    const year = await this.prisma.ani_universitari.findUnique({ where: { pk_an_universitar: yearId } });
    if (!year) throw new NotFoundException(`Anul universitar ${yearId} nu exista`);

    const enrolments = await this.prisma.studenti_grupe.findMany({
      where: { pk_grupa: groupId, pk_an_universitar: yearId },
      include: { studenti: true, note: { where: { pk_disciplina: disciplineId } } },
      orderBy: [{ studenti: { nume_student: 'asc' } }, { studenti: { prenume_student: 'asc' } }],
    });
    return {
      grupa: group.cod_grupa,
      disciplina: discipline.denumire_disciplina,
      cod_disciplina: discipline.cod_disciplina, // capitolul 12: numele fisierului exportat
      an_universitar: year.cod_an_universitar,
      randuri: enrolments.map((e) => ({
        pk_student_grupa: e.pk_student_grupa,
        pk_student: e.pk_student,
        nume_student: e.studenti.nume_student,
        prenume_student: e.studenti.prenume_student,
        nota: e.note[0]?.nota ?? null, // cel mult o nota pe disciplina (uk_note_stud_disc)
        data_examen: e.note[0]?.data_examen ?? null,
      })),
    };
  }

  // Capitolul 12: catalogul ca fisier CSV, pentru Excel sau pentru arhiva secretariatului
  async exportCatalog(groupId: number, disciplineId: number, yearId: number) {
    const catalog = await this.findCatalog(groupId, disciplineId, yearId);
    const rows = catalog.randuri.map((r, index) => [
      index + 1,
      r.nume_student,
      r.prenume_student,
      r.nota,
      r.data_examen ? r.data_examen.toISOString().slice(0, 10) : null,
    ]);
    const csv = toCsv([['Nr.', 'Nume', 'Prenume', 'Nota', 'Data examenului'], ...rows]);
    const fileName = `catalog-${catalog.grupa}-${catalog.cod_disciplina}-${catalog.an_universitar ?? yearId}.csv`;
    return { fileName, csv };
  }

  // Salveaza notele trimise: adauga, modifica sau sterge, doar unde s-a schimbat ceva.
  async saveGrades(dto: SaveGradesDto): Promise<{ adaugate: number; modificate: number; sterse: number }> {
    await this.checkDiscipline(dto.grupa, dto.disciplina);

    // notele actuale ale studentilor inscrisi in grupa in acel an, la disciplina aleasa
    const enrolments = await this.prisma.studenti_grupe.findMany({
      where: { pk_grupa: dto.grupa, pk_an_universitar: dto.an },
      select: {
        pk_student_grupa: true,
        note: { where: { pk_disciplina: dto.disciplina }, select: { nota: true } },
      },
    });
    const current = new Map<number, number | null>(
      enrolments.map((e) => [e.pk_student_grupa, e.note[0]?.nota ?? null]),
    );

    // regula: se pot da note doar studentilor inscrisi in grupa, in anul ales
    const strangers = dto.note.filter((n) => !current.has(n.pk_student_grupa));
    if (strangers.length > 0) {
      throw new BadRequestException(
        'Unii studenți nu sunt înscriși în această grupă în anul universitar ales',
      );
    }

    const changes = planGradeChanges(current, dto.note);
    const data_examen = new Date(dto.data_examen);
    // toate scrierile intr-o tranzactie (capitolul 8): se salveaza toate notele sau niciuna
    await this.prisma.$transaction(async (tx) => {
      for (const c of changes.create) {
        await tx.note.create({
          data: {
            pk_student_grupa: c.pk_student_grupa,
            pk_disciplina: dto.disciplina,
            nota: c.nota,
            data_examen,
          },
        });
      }
      for (const c of changes.update) {
        await tx.note.updateMany({
          where: { pk_student_grupa: c.pk_student_grupa, pk_disciplina: dto.disciplina },
          data: { nota: c.nota, data_examen },
        });
      }
      if (changes.remove.length > 0) {
        await tx.note.deleteMany({
          where: { pk_student_grupa: { in: changes.remove }, pk_disciplina: dto.disciplina },
        });
      }
    });
    return {
      adaugate: changes.create.length,
      modificate: changes.update.length,
      sterse: changes.remove.length,
    };
  }

  private async findGroup(groupId: number) {
    const group = await this.prisma.grupe.findUnique({ where: { pk_grupa: groupId } });
    if (!group) throw new NotFoundException(`Grupa ${groupId} nu exista`);
    return group;
  }

  // regula: disciplina trebuie sa fie a specializarii si anului de studiu ale grupei
  private async checkDiscipline(groupId: number, disciplineId: number) {
    const group = await this.findGroup(groupId);
    const discipline = await this.prisma.discipline.findUnique({ where: { pk_disciplina: disciplineId } });
    if (!discipline) throw new NotFoundException(`Disciplina ${disciplineId} nu exista`);
    if (
      discipline.pk_specializare !== group.pk_specializare ||
      discipline.pk_an_studiu !== group.pk_an_studiu
    ) {
      throw new BadRequestException(
        `Disciplina ${discipline.cod_disciplina} nu se studiază în grupa ${group.cod_grupa}`,
      );
    }
    return { group, discipline };
  }
}
