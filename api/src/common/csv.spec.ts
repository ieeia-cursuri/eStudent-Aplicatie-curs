import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from './csv.js';

describe('toCsv', () => {
  it('separa celulele cu ; si liniile cu \\r\\n', () => {
    expect(toCsv([['nume', 'nota'], ['Andrieș', 9], ['Bîrsan', null]])).toBe(
      'nume;nota\r\nAndrieș;9\r\nBîrsan;\r\n',
    );
  });

  it('pune intre ghilimele celulele cu ; sau ghilimele', () => {
    expect(toCsv([['a;b', 'Ion "Nelu"']])).toBe('"a;b";"Ion ""Nelu"""\r\n');
  });
});

describe('parseCsv', () => {
  it('citeste liniile si celulele, fara BOM si fara liniile goale', () => {
    expect(parseCsv('\uFEFFnume;prenume\r\nPopa;Ana\r\n\r\nIon;\n')).toEqual([
      ['nume', 'prenume'],
      ['Popa', 'Ana'],
      ['Ion', ''],
    ]);
  });

  it('intoarce exact ce a scris toCsv', () => {
    const rows = [['a;b', 'Ion "Nelu"', 'x\ny']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});
