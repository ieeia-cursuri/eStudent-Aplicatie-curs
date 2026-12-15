// Transforma diagramele SVG din docs/img in PNG (pentru documentul Word).
// Utilizare: node scripts/capturi/svg-png.mjs docs/img/arhitectura.svg [...]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { porneste } from './browser.mjs';

const browser = await porneste();
for (const fisier of process.argv.slice(2)) {
  const svg = readFileSync(fisier, 'utf8');
  const [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const pagina = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
  await pagina.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  const iesire = resolve(fisier.replace(/\.svg$/, '.png'));
  await pagina.locator('svg').screenshot({ path: iesire });
  console.log('scris', iesire.split(/[\\/]docs[\\/]/).pop());
  await pagina.close();
}
await browser.close();
