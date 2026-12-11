// Fisierele CSV (Comma-Separated Values): un tabel scris ca text, o linie pe rand.
// Folosim ';' ca separator, ca Excel cu setarile romanesti sa deschida fisierul pe coloane
// (virgula este separatorul zecimal in romana).
export const SEPARATOR = ';';

// O celula: text, numar sau gol (null)
export type CsvCell = string | number | null;

// Tabel -> text CSV. O celula care contine separatorul, ghilimele sau un sfarsit de linie
// se pune intre ghilimele, iar ghilimelele din ea se dubleaza: Ion "Nelu" -> "Ion ""Nelu""".
export function toCsv(rows: CsvCell[][]): string {
  return rows.map((row) => row.map(formatCell).join(SEPARATOR)).join('\r\n') + '\r\n';
}

function formatCell(cell: CsvCell): string {
  if (cell === null) return '';
  const text = String(cell);
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// Text CSV -> tabel de texte. Accepta: BOM-ul pus de Excel la inceput, linii terminate
// cu \r\n sau \n, celule intre ghilimele (cu separatori sau ghilimele dublate in ele).
// Liniile goale sunt ignorate.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false; // suntem in interiorul unor ghilimele?
  const source = text.startsWith('\uFEFF') ? text.slice(1) : text;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') {
        cell += '"'; // ghilimele dublate = o ghilimea in text
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === SEPARATOR) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && source[i + 1] === '\n') i++;
      row.push(cell);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}
