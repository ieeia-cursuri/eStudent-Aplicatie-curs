import { Test, TestingModule } from '@nestjs/testing';
import { StatusController } from './status.controller.js';

// Test unitar: controlerul este creat de Nest si raspunde fara server HTTP.
describe('StatusController', () => {
  let controller: StatusController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [StatusController],
    }).compile();

    controller = module.get<StatusController>(StatusController);
  });

  it('raspunde cu numele aplicatiei si ora curenta', () => {
    const stare = controller.getStatus();
    expect(stare.aplicatie).toBe('eStudent');
    // ora este un moment valid, cel mult de acum o secunda
    expect(Date.now() - Date.parse(stare.ora)).toBeLessThan(1000);
  });
});
