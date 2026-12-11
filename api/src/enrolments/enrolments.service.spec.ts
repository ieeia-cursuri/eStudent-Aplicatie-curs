import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { EnrolmentsService } from './enrolments.service.js';

// Test unitar: scrierile se fac prin "tx", clientul primit de functia din $transaction,
// nu prin clientul obisnuit (altfel nu ar face parte din tranzactie).
describe('EnrolmentsService.enrol', () => {
  let service: EnrolmentsService;
  const tx = { studenti_grupe: { create: vi.fn() } };
  const prisma = {
    grupe: { findUnique: vi.fn() },
    ani_universitari: { findUnique: vi.fn() },
    studenti: { count: vi.fn() },
    studenti_grupe: { create: vi.fn() },
    $transaction: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    prisma.grupe.findUnique.mockResolvedValue({ pk_grupa: 3 });
    prisma.ani_universitari.findUnique.mockResolvedValue({ pk_an_universitar: 3 });
    prisma.studenti.count.mockResolvedValue(2);
    prisma.$transaction.mockImplementation((fn: (t: typeof tx) => Promise<unknown>) => fn(tx));
    const moduleRef = await Test.createTestingModule({
      providers: [EnrolmentsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(EnrolmentsService);
  });

  it('inscrie fiecare student o singura data, in tranzactie', async () => {
    const result = await service.enrol({ pk_grupa: 3, pk_an_universitar: 3, studenti: [1, 2, 1] });
    expect(result).toEqual({ inscrisi: 2 });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.studenti_grupe.create).toHaveBeenCalledTimes(2);
    expect(prisma.studenti_grupe.create).not.toHaveBeenCalled();
  });

  it('o eroare in tranzactie ajunge la apelant', async () => {
    tx.studenti_grupe.create.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('uk_stud_grupe_an'));
    await expect(service.enrol({ pk_grupa: 3, pk_an_universitar: 3, studenti: [1, 2] })).rejects.toThrow(
      'uk_stud_grupe_an',
    );
  });
});
