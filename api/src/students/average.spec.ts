import { earnedCredits, weightedAverage } from './average.js';

// Test unitar pentru functiile de calcul: nu are nevoie de Nest sau de baza de date.
describe('weightedAverage', () => {
  it('pondereaza notele cu creditele', () => {
    // (9 x 5 + 10 x 4) / 9 = 85 / 9 = 9.444...
    expect(
      weightedAverage([
        { nota: 9, credite: 5 },
        { nota: 10, credite: 4 },
      ]),
    ).toBe(9.44);
  });

  it('intoarce null cand nu exista note', () => {
    expect(weightedAverage([])).toBeNull();
  });
});

describe('earnedCredits', () => {
  it('numara doar creditele disciplinelor promovate', () => {
    expect(
      earnedCredits([
        { nota: 4, credite: 5 },
        { nota: 7, credite: 4 },
      ]),
    ).toBe(4);
  });
});
