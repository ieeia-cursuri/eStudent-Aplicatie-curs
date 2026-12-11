import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogService } from './catalog.service.js';

// Test unitar cu un mock: in locul lui PrismaService (baza de date reala) dam serviciului
// un obiect cu functii simulate (vi.fn). Testam doar regulile din CatalogService.
describe('CatalogService.saveGrades', () => {
  let service: CatalogService;
  // doar metodele folosite de serviciu; fiecare intoarce ce ii spunem in test
  const prisma = {
    grupe: { findUnique: vi.fn() },
    discipline: { findUnique: vi.fn() },
    studenti_grupe: { findMany: vi.fn() },
    note: { create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
    // tranzactia simulata (capitolul 8): apeleaza functia primita cu acelasi mock
    $transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.$transaction.mockImplementation((fn: (tx: typeof prisma) => Promise<unknown>) => fn(prisma));
    // grupa 6403: specializarea 1, anul de studiu 4
    prisma.grupe.findUnique.mockResolvedValue({
      pk_grupa: 5,
      cod_grupa: '6403',
      pk_specializare: 1,
      pk_an_studiu: 4,
    });
    // modulul de test: serviciul adevarat, cu PrismaService inlocuit de mock
    const moduleRef = await Test.createTestingModule({
      providers: [CatalogService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(CatalogService);
  });

  const dto = (note: { pk_student_grupa: number; nota: number | null }[], disciplina = 7) => ({
    grupa: 5,
    disciplina,
    an: 3,
    data_examen: '2027-01-20',
    note,
  });

  it('refuza o disciplina a altei specializari, fara sa scrie nimic', async () => {
    prisma.discipline.findUnique.mockResolvedValue({
      pk_disciplina: 1,
      cod_disciplina: 'POO',
      pk_specializare: 2,
      pk_an_studiu: 3,
    });
    await expect(service.saveGrades(dto([{ pk_student_grupa: 30, nota: 9 }], 1))).rejects.toThrow(
      BadRequestException,
    );
    expect(prisma.note.create).not.toHaveBeenCalled();
  });

  it('refuza un student care nu este inscris in grupa', async () => {
    prisma.discipline.findUnique.mockResolvedValue({
      pk_disciplina: 7,
      cod_disciplina: 'SAD1',
      pk_specializare: 1,
      pk_an_studiu: 4,
    });
    prisma.studenti_grupe.findMany.mockResolvedValue([{ pk_student_grupa: 30, note: [] }]);
    await expect(service.saveGrades(dto([{ pk_student_grupa: 99, nota: 9 }]))).rejects.toThrow(
      'Unii studenți nu sunt înscriși în această grupă în anul universitar ales',
    );
    expect(prisma.note.create).not.toHaveBeenCalled();
  });

  it('o grupa inexistenta: NotFoundException', async () => {
    prisma.grupe.findUnique.mockResolvedValue(null);
    await expect(service.saveGrades(dto([]))).rejects.toThrow(NotFoundException);
  });

  it('adauga, modifica si sterge doar notele schimbate', async () => {
    prisma.discipline.findUnique.mockResolvedValue({
      pk_disciplina: 7,
      cod_disciplina: 'SAD1',
      pk_specializare: 1,
      pk_an_studiu: 4,
    });
    prisma.studenti_grupe.findMany.mockResolvedValue([
      { pk_student_grupa: 30, note: [] }, // fara nota
      { pk_student_grupa: 31, note: [{ nota: 6 }] },
      { pk_student_grupa: 32, note: [{ nota: 8 }] },
    ]);
    const result = await service.saveGrades(
      dto([
        { pk_student_grupa: 30, nota: 10 },
        { pk_student_grupa: 31, nota: 7 },
        { pk_student_grupa: 32, nota: null },
      ]),
    );
    expect(result).toEqual({ adaugate: 1, modificate: 1, sterse: 1 });
    expect(prisma.note.create).toHaveBeenCalledWith({
      data: { pk_student_grupa: 30, pk_disciplina: 7, nota: 10, data_examen: new Date('2027-01-20') },
    });
    expect(prisma.note.updateMany).toHaveBeenCalledWith({
      where: { pk_student_grupa: 31, pk_disciplina: 7 },
      data: { nota: 7, data_examen: new Date('2027-01-20') },
    });
    expect(prisma.note.deleteMany).toHaveBeenCalledWith({
      where: { pk_student_grupa: { in: [32] }, pk_disciplina: 7 },
    });
  });
});
