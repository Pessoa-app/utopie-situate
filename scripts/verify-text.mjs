// Verifica finale: il testo di ogni pagina pubblicata in dist/index.html
// deve coincidere con content/pages.json (stesso testo, stesso ordine).
// Esclude solo ciò che l'interfaccia aggiunge (elementi con data-ui) e il numero
// di pagina del piede, che nel libro è generato da un contatore.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';
import { orderOf, renumbered } from './order.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/pages.json'), 'utf8'));
const file = fs.existsSync(path.join(ROOT, 'dist/index.html')) ? 'dist/index.html' : 'src/generated/pages.html';
const doc = parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
const flat = (s) => s.replace(/[\s ­]+/g, '').toLowerCase();
const norm = (s) => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

const sections = doc.querySelectorAll('section.page[data-index]');
let ok = 0;
const bad = [];
const expected = orderOf(pages.map((p) => p.index));
let pos = 0;
for (const sec of sections) {
  const i = +sec.getAttribute('data-index');
  while (pos < expected.length && expected[pos] !== i) pos++; // (nel prototipo alcune pagine mancano)
  if (pos >= expected.length) bad.push(`pagina ${i}: fuori ordine`);
  const p = renumbered(pages[i]);
  if (p.page != null && sec.id !== `p-${p.page}`) bad.push(`pagina ${i}: id ${sec.id}, atteso p-${p.page}`);
  sec.querySelectorAll('[data-ui]').forEach((n) => n.remove());
  // 1) identico all'HTML originale (testo esatto, maiuscole e spazi normalizzati)
  const orig = norm(parse(p.html).textContent);
  const mine = norm(sec.textContent);
  if (orig !== mine) bad.push(`pagina ${i} (${p.label}): testo diverso dall'HTML originale`);
  // 2) coincide con il campo text di pages.json
  sec.querySelectorAll('.pgnum').forEach((n) => n.set_content(''));
  if (flat(sec.textContent) !== flat(p.text)) bad.push(`pagina ${i} (${p.label}): non coincide con pages.json.text`);
  else ok++;
  // 3) niente note di impaginazione
  if (/showLayoutNotes|nota di impaginazione/i.test(sec.outerHTML)) bad.push(`pagina ${i}: contiene note di impaginazione`);
  // 4) immagini con alt
  sec.querySelectorAll('img').forEach((im) => { if (!im.hasAttribute('alt')) bad.push(`pagina ${i}: immagine senza alt`); });
}
console.log(`verifica testo (${file}): ${ok}/${sections.length} pagine coincidono con pages.json`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
