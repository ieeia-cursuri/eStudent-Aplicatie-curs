// Lectiile (docs/NN-*.md) au structura comuna a cursului, iar imaginile
// la care trimit exista in repository.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const lectii = readdirSync('docs').filter((f) => /^\d\d-.*\.md$/.test(f)).sort();

test('exista lectia 00 si lectiile sunt numerotate fara goluri', () => {
  assert.ok(lectii.length > 0);
  lectii.forEach((f, i) => assert.equal(f.slice(0, 2), String(i).padStart(2, '0'), `lectia ${f}`));
});

for (const f of lectii) {
  const text = readFileSync(`docs/${f}`, 'utf8');
  const nr = Number(f.slice(0, 2));

  test(`${f}: capitolele obligatorii`, () => {
    const obligatorii = ['Obiectivul', 'Ce trebuie să știi', 'Testează', 'Lucrează singur', 'Întrebări'];
    if (nr > 0) obligatorii.push('Ce s-a schimbat');
    for (const c of obligatorii) {
      assert.match(text, new RegExp(`^## .*${c}`, 'm'), `lipseste capitolul „${c}”`);
    }
    if (nr > 0) {
      // fiecare concept are perechea teorie -> in proiect -> rezultat
      assert.match(text, /^### Teorie/m);
      assert.match(text, /^### În proiect/m);
      assert.match(text, /^### Rezultat/m);
    }
  });

  test(`${f}: imaginile exista`, () => {
    for (const m of text.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)) {
      assert.ok(existsSync(`docs/${m[1]}`), `lipseste imaginea ${m[1]}`);
    }
  });

  test(`${f}: legaturile spre alte lectii exista`, () => {
    for (const m of text.matchAll(/\]\((\d\d-[^)#]+\.md)/g)) {
      assert.ok(existsSync(`docs/${m[1]}`), `lipseste lectia ${m[1]}`);
    }
  });

  test(`${f}: fara date personale`, () => {
    assert.doesNotMatch(text, /C:\\Users\\|@academic\./i);
  });
}
