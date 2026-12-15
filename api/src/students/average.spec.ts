import { describe, expect, it } from 'vitest';
import { weightedAverage } from './average.js';

// Test unitar: o functie pura, fara Nest si fara baza de date.
// describe grupeaza testele unei functii; fiecare it este un test, cu un nume care spune ce verifica.
describe('weightedAverage', () => {
  it('pondereaza notele cu creditele', () => {
    // (9 x 5 + 10 x 4) / 9 = 85 / 9 = 9,444... rotunjit la 9,44
    const average = weightedAverage([
      { nota: 9, credite: 5 },
      { nota: 10, credite: 4 },
    ]);
    expect(average).toBe(9.44);
  });

  it('intoarce null cand nu exista note', () => {
    expect(weightedAverage([])).toBeNull();
  });
});
