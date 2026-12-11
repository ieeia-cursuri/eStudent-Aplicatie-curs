import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { StatusController } from './status.controller.js';

// Test unitar: controlerul este creat de Nest si raspunde fara server HTTP.
// Baza de date este inlocuita de un mock (capitolul 7), ca sa putem simula si o baza oprita.
describe('StatusController', () => {
  let controller: StatusController;
  const prisma = { $queryRaw: vi.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StatusController],
      providers: [{ provide: PrismaService, useValue: prisma }],
    }).compile();

    controller = module.get<StatusController>(StatusController);
  });

  it('raspunde cu numele aplicatiei si ora curenta', () => {
    const stare = controller.getStatus();
    expect(stare.aplicatie).toBe('eStudent');
    // ora este un moment valid, cel mult de acum o secunda
    expect(Date.now() - Date.parse(stare.ora)).toBeLessThan(1000);
  });

  it('baza de date raspunde: ok', async () => {
    prisma.$queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    await expect(controller.checkDatabase()).resolves.toEqual({ baza_de_date: 'ok' });
  });

  it('baza de date nu raspunde: 503', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:5440'));
    await expect(controller.checkDatabase()).rejects.toThrow(ServiceUnavailableException);
  });
});
