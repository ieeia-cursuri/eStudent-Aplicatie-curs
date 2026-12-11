import { fullDistribution } from './grade-scale.js';

describe('fullDistribution', () => {
  it('toate notele de la 1 la 10, cu 0 pentru cele care lipsesc', () => {
    const d = fullDistribution([
      [10, 2],
      [5, 3],
    ]);
    expect(d).toHaveLength(10);
    expect(d[0]).toEqual({ nota: 1, numar: 0 });
    expect(d[4]).toEqual({ nota: 5, numar: 3 });
    expect(d[9]).toEqual({ nota: 10, numar: 2 });
  });
});
