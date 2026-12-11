import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { earnedCredits, weightedAverage } from './average.js';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';

// O pagina din lista studentilor: elementele si informatiile pentru paginare.
export interface Page<T> {
  elemente: T[];
  total: number; // cate linii respecta filtrul, in total
  pagina: number;
  pe_pagina: number;
}

// Serviciul studentilor.
@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  // Lista studentilor, ordonata dupa nume, cu cautare si paginare.
  // search: o parte din nume sau prenume (fara diferenta intre litere mari si mici)
  async findAll(search: string, page: number, perPage: number): Promise<Page<StudentRow>> {
    const where = search
      ? {
          OR: [
            { nume_student: { contains: search, mode: 'insensitive' as const } },
            { prenume_student: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};
    // doua interogari: numarul total si liniile paginii cerute
    const [total, elemente] = await Promise.all([
      this.prisma.studenti.count({ where }),
      this.prisma.studenti.findMany({
        where,
        orderBy: [{ nume_student: 'asc' }, { prenume_student: 'asc' }],
        skip: (page - 1) * perPage, // cate linii sarim
        take: perPage, // cate linii luam
        select: {
          pk_student: true,
          nume_student: true,
          prenume_student: true,
          nr_matricol: true,
          email: true,
        },
      }),
    ]);
    return { elemente, total, pagina: page, pe_pagina: perPage };
  }

  // Fisa unui student: datele lui si inscrierile pe ani, fiecare cu grupa si notele.
  // include = aduce si liniile din tabelele legate (relatiile din schema Prisma).
  async findOne(id: number) {
    const student = await this.prisma.studenti.findUnique({
      where: { pk_student: id },
      include: {
        studenti_grupe: {
          orderBy: { ani_universitari: { cod_an_universitar: 'asc' } },
          include: {
            ani_universitari: true,
            grupe: { include: { specializari: true, ani_studiu: true } },
            note: {
              orderBy: [{ discipline: { semestru: 'asc' } }, { discipline: { denumire_disciplina: 'asc' } }],
              include: { discipline: true },
            },
          },
        },
      },
    });
    if (!student) {
      // Nest transforma exceptia in raspunsul 404 Not Found
      throw new NotFoundException(`Studentul ${id} nu exista`);
    }
    // pentru fiecare an: media ponderata si creditele obtinute
    // "...inscriere" copiaza toate campurile inscrierii, apoi adaugam doua campuri noi
    const inscrieri = student.studenti_grupe.map((inscriere) => {
      const grades = inscriere.note.map((n) => ({ nota: n.nota, credite: n.discipline.credite }));
      return {
        ...inscriere,
        media_ponderata: weightedAverage(grades),
        credite_obtinute: earnedCredits(grades),
      };
    });
    return { ...student, studenti_grupe: inscrieri };
  }

  // Adauga un student. Datele au fost deja verificate de ValidationPipe.
  create(dto: CreateStudentDto) {
    return this.prisma.studenti.create({ data: { ...dto, data_nasterii: toDate(dto.data_nasterii) } });
  }

  // Capitolul 12: adauga toti studentii dintr-un fisier, cu o singura comanda INSERT.
  // createMany este o singura instructiune SQL: se adauga toti sau niciunul
  // (de exemplu, daca un numar matricol exista deja, PrismaExceptionFilter raspunde cu 409).
  async createMany(dtos: CreateStudentDto[]): Promise<{ importati: number }> {
    const result = await this.prisma.studenti.createMany({
      data: dtos.map((dto) => ({ ...dto, data_nasterii: toDate(dto.data_nasterii) })),
    });
    return { importati: result.count };
  }

  // Modifica doar campurile primite; 404 daca studentul nu exista.
  async update(id: number, dto: UpdateStudentDto) {
    await this.ensureExists(id);
    return this.prisma.studenti.update({
      where: { pk_student: id },
      data: { ...dto, data_nasterii: toDate(dto.data_nasterii) },
    });
  }

  // Sterge studentul; 404 daca nu exista. Daca studentul este inscris intr-o grupa, baza de date
  // refuza (cheia straina fk_stud_grupe_stud), iar PrismaExceptionFilter raspunde cu 409.
  async remove(id: number): Promise<void> {
    await this.ensureExists(id);
    await this.prisma.studenti.delete({ where: { pk_student: id } });
  }

  private async ensureExists(id: number): Promise<void> {
    const count = await this.prisma.studenti.count({ where: { pk_student: id } });
    if (count === 0) throw new NotFoundException(`Studentul ${id} nu exista`);
  }
}

// "2004-03-12" -> obiect Date (Prisma cere Date pentru coloanele de tip date).
// undefined (camp netrimis) ramane undefined, adica "nu schimba"; null sterge valoarea.
function toDate(value: string | null | undefined): Date | null | undefined {
  if (value === undefined || value === null) return value;
  return new Date(value);
}

// O linie din lista studentilor (doar coloanele afisate in tabel)
export interface StudentRow {
  pk_student: number;
  nume_student: string;
  prenume_student: string;
  nr_matricol: number | null;
  email: string | null;
}
