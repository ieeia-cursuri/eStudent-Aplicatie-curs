import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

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
}

// O linie din lista studentilor (doar coloanele afisate in tabel)
export interface StudentRow {
  pk_student: number;
  nume_student: string;
  prenume_student: string;
  nr_matricol: number | null;
  email: string | null;
}
