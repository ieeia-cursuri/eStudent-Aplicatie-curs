import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Candidate, EnrolledStudent, EnrolStudentsResult } from '@estudent/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { EnrolStudentsDto } from './dto/enrol-students.dto.js';

// Inscrierile studentilor in grupe, pe ani universitari
@Injectable()
export class EnrolmentsService {
  constructor(private readonly prisma: PrismaService) {}

  // Studentii inscrisi intr-o grupa intr-un an universitar, ordonati dupa nume
  async findByGroup(groupId: number, yearId: number): Promise<EnrolledStudent[]> {
    const rows = await this.prisma.studenti_grupe.findMany({
      where: { pk_grupa: groupId, pk_an_universitar: yearId },
      include: { studenti: true },
      orderBy: [{ studenti: { nume_student: 'asc' } }, { studenti: { prenume_student: 'asc' } }],
    });
    return rows.map((r) => ({
      pk_student_grupa: r.pk_student_grupa,
      pk_student: r.pk_student,
      nume_student: r.studenti.nume_student,
      prenume_student: r.studenti.prenume_student,
    }));
  }

  // Studentii care nu sunt inscrisi in anul universitar dat, cu ultima lor grupa
  async findCandidates(yearId: number): Promise<Candidate[]> {
    const students = await this.prisma.studenti.findMany({
      // none: niciuna dintre inscrierile studentului nu este in anul dat
      where: { studenti_grupe: { none: { pk_an_universitar: yearId } } },
      include: {
        studenti_grupe: {
          include: { grupe: true, ani_universitari: true },
          orderBy: { pk_an_universitar: 'desc' },
          take: 1,
        },
      },
      orderBy: [{ nume_student: 'asc' }, { prenume_student: 'asc' }],
    });
    return students.map((s) => {
      const last = s.studenti_grupe[0];
      return {
        pk_student: s.pk_student,
        nume_student: s.nume_student,
        prenume_student: s.prenume_student,
        ultima_grupa: last ? `${last.grupe.cod_grupa} (${last.ani_universitari.cod_an_universitar})` : null,
      };
    });
  }

  // Inscrie toti studentii din lista, sau niciunul: scrierile sunt intr-o singura tranzactie.
  async enrol(dto: EnrolStudentsDto): Promise<EnrolStudentsResult> {
    // Set: fiecare cheie o singura data, chiar daca a fost trimisa de doua ori
    const students = [...new Set(dto.studenti)];
    await this.checkExists(dto.pk_grupa, dto.pk_an_universitar, students);

    // $transaction: daca o scriere esueaza (de exemplu, studentul este deja inscris in acel an,
    // constrangerea uk_stud_grupe_an), PostgreSQL anuleaza si scrierile facute inainte.
    await this.prisma.$transaction(async (tx) => {
      for (const pk_student of students) {
        await tx.studenti_grupe.create({
          data: { pk_student, pk_grupa: dto.pk_grupa, pk_an_universitar: dto.pk_an_universitar },
        });
      }
    });
    return { inscrisi: students.length };
  }

  private async checkExists(groupId: number, yearId: number, students: number[]): Promise<void> {
    const group = await this.prisma.grupe.findUnique({ where: { pk_grupa: groupId } });
    if (!group) throw new NotFoundException(`Grupa ${groupId} nu exista`);
    const year = await this.prisma.ani_universitari.findUnique({ where: { pk_an_universitar: yearId } });
    if (!year) throw new NotFoundException(`Anul universitar ${yearId} nu exista`);
    const found = await this.prisma.studenti.count({ where: { pk_student: { in: students } } });
    if (found !== students.length) throw new BadRequestException('Unii studenți din listă nu există');
  }
}
