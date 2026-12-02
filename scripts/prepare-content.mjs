// Prepara i contenuti del libro per il sito.
// Legge content/pages.json e content/chapters.json, NON modifica mai il testo:
// aggiunge solo attributi, classi e involucri (span/a) attorno al testo esistente.
// Alla fine verifica che il testo di ogni pagina sia identico all'originale.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, TextNode, HTMLElement } from 'node-html-parser';
import sharp from 'sharp';
import { orderOf, renumbered } from './order.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_GEN = path.join(ROOT, 'src/generated');
const PUB = path.join(ROOT, 'public');
const IMG_OUT = path.join(PUB, 'img');
const WIDTHS = [640, 1280, 1920, 2400];

// Pagine incluse. Nel prototipo: copertina → Apertura + «Unite i puntini».
// Con FULL=1 (o quando il prototipo sarà approvato) si includono tutte.
const ALL = process.env.PROTO !== '1';
const PROTO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 84];

const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/pages.json'), 'utf8'));
const chapters = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/chapters.json'), 'utf8'));
const include = orderOf(ALL ? pages.map((p) => p.index) : PROTO);

fs.mkdirSync(OUT_GEN, { recursive: true });
fs.mkdirSync(IMG_OUT, { recursive: true });

// ---------- capitoli e slug ----------
const SLUGS = [
  'copertina', 'apertura', 'due-parole', 'intermezzo', 'capitolo-2020', 'capitolo-2021',
  'digressione', 'capitolo-2022', 'capitolo-2026', 'metodo', 'gioco', 'epilogo',
  'cronologia', 'glossario', 'indice-tematico', 'note', 'bibliografia', 'crediti', 'quarta',
];
const chapterOf = {};
const chapterList = chapters.map((c, i) => {
  c.pages.forEach((p) => (chapterOf[p] = i));
  return { title: c.title, slug: SLUGS[i], pages: c.pages, start: c.pages[0] };
});

// ---------- utilità testo ----------
const norm = (s) => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const flat = (s) => s.replace(/[\s ­]+/g, '').toLowerCase();
const decode = (s) => parse(`<div>${s}</div>`).textContent; // decodifica entità

function textOf(html) {
  return norm(decode(parse(html).textContent.replace(/&nbsp;/g, ' ')));
}

// ---------- note e glossario, letti dalle pagine del libro ----------
function readNotes() {
  const root = parse(pages[132].html);
  const notes = {};
  root.querySelectorAll('div[style*="grid-template-columns: 6mm 1fr"]').forEach((row) => {
    const kids = row.childNodes.filter((n) => n instanceof HTMLElement);
    const n = norm(kids[0].textContent);
    notes[n] = kids[1].innerHTML.replace(/<span class="sc-interp">|<\/span>/g, '').trim();
  });
  return notes;
}
function readGlossary() {
  const out = [];
  for (const i of [129, 130]) {
    const root = parse(pages[i].html);
    root.querySelectorAll('div[style*="grid-template-columns: 34mm 1fr"]').forEach((row) => {
      const kids = row.childNodes.filter((n) => n instanceof HTMLElement);
      out.push({
        term: norm(kids[0].textContent).replace(/­/g, ''),
        def: kids[1].innerHTML.replace(/<span class="sc-interp">|<\/span>/g, '').trim(),
        page: pages[i].page,
      });
    });
  }
  return out;
}
const notes = readNotes();
const glossary = readGlossary();

// Varianti con cui i termini del glossario compaiono nel testo corrente.
const GLOSS_RX = {
  'Appezzottamento': /\bappezzottament[oi]\b/i,
  'Askēsis': /\baskēsis\b/i,
  'Barbaro gentile': /\bbarbar[oi] gentil[ei]\b/i,
  'Checkpoint': /\bcheck[­-]?point\b/i,
  'Gioco critico': /\bgioc(?:o|hi) critic(?:o|i)\b/i,
  'Jammer': /\bjammer\b/i,
  'Mentore': /\bmentor[ei]\b/i,
  'Oracolo': /\boracol[oi]\b/i,
  'Residenza': /\bresidenz[ae]\b/i,
  'Spazio di mezzo': /\bspazi[oi]? di mezzo\b/i,
  'Third place': /\bthird place\b/i,
  'Transitorio-strutturato': /\btransitori[oa]-strutturat[oa]\b/i,
  'Utopia situata': /\butopi[ae] situat[ae]\b/, // minuscolo: «Utopie Situate» è il titolo
  'Warm data': /\bwarm data\b/i,
};
glossary.forEach((g) => { g.id = g.term.toLowerCase().replace(/[^a-zà-ÿē]+/g, '-'); });

// ---------- immagini ----------
const usedImages = new Set();
function imgBase(src) { return path.basename(src).replace(/\.[^.]+$/, ''); }

async function convertImage(src) {
  const abs = path.join(ROOT, src);
  const base = imgBase(src);
  if (src.endsWith('.svg')) {
    const dst = path.join(IMG_OUT, path.basename(src));
    if (!fs.existsSync(dst)) fs.copyFileSync(abs, dst);
    return { svg: `img/${path.basename(src)}` };
  }
  const meta = await sharp(abs).metadata();
  const widths = WIDTHS.filter((w) => w < meta.width).concat(meta.width > 2400 ? [] : [meta.width]);
  const uniq = [...new Set(widths.map((w) => Math.min(w, 2400)))].sort((a, b) => a - b);
  for (const w of uniq) {
    const dst = path.join(IMG_OUT, `${base}-${w}.webp`);
    if (!fs.existsSync(dst)) {
      await sharp(abs).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(dst);
    }
  }
  return { widths: uniq, w: meta.width, h: meta.height, base };
}

// ---------- trasformazione di una pagina ----------
function replaceText(t, html) {
  const parent = t.parentNode;
  const nodes = parse(html).childNodes;
  nodes.forEach((n) => (n.parentNode = parent));
  parent.childNodes.splice(parent.childNodes.indexOf(t), 1, ...nodes);
}

function walkText(node, fn, skip) {
  for (const child of [...node.childNodes]) {
    if (child instanceof TextNode) fn(child);
    else if (child instanceof HTMLElement && !skip(child)) walkText(child, fn, skip);
  }
}

// Quarta di copertina: al posto del solo logo Pessoa, la barra loghi del colophon (Pessoa · Regione Campania).
const LOGHI_QUARTA = '<img src="assets/footer-loghi-senza-diarc.png" alt="Pessoa Luna Park · Regione Campania — Progetto realizzato con il contributo della Regione Campania, Direzione Generale Governo del Territorio, ai sensi della Legge Regionale 19/2019" style="width: 100%; height: auto; display: block; align-self: stretch;">';

// Le tavole fotografiche a piena pagina nel sorgente sono <image-slot> (componente di Claude Design): diventano <img>.
const SLOT_RE = /<image-slot\b[^>]*?\bsrc="([^"]+)"[^>]*?(?:\bplaceholder="([^"]*)")?[^>]*>\s*<\/image-slot>/g;
function slotsToImg(html) {
  return html.replace(SLOT_RE, (_, s, alt = '') => `<img src="${s}" alt="${alt}" style="width: 100%; height: 100%; object-fit: cover; display: block;">`);
}

function transformPage(p, imgInfo) {
  let src = slotsToImg(p.html);
  if (p.label === 'Quarta di copertina') {
    src = src.replace(/<img[^>]*src="assets\/pessoa-logo\.svg"[^>]*>/, LOGHI_QUARTA);
    if (!src.includes('footer-loghi')) throw new Error('quarta: logo Pessoa non trovato');
  }
  const root = parse(src, { comment: false });
  const section = root.querySelector('section');
  // via gli attributi tecnici del sorgente e gli involucri dell'interpolazione
  root.querySelectorAll('[data-dc-tpl]').forEach((el) => el.removeAttribute('data-dc-tpl'));
  section.removeAttribute('data-dc-tpl');
  root.querySelectorAll('span.sc-interp').forEach((el) => el.replaceWith(el.innerHTML));

  const all = [section, ...section.querySelectorAll('*')];
  for (const el of all) {
    let st = el.getAttribute('style');
    if (!st) continue;
    // corpi tipografici → variabile, per la versione riflowata
    st = st.replace(/font-size:\s*([\d.]+)px/g, (_, n) => {
      const v = parseFloat(n);
      if (v >= 30) el.setAttribute('data-rise', '');
      return `--n: ${n}px`;
    });
    el.setAttribute('style', st);
    const tag = el.tagName?.toLowerCase();
    const cls = [];
    if (/position:\s*absolute/.test(st) && /bottom:\s*8mm/.test(st)) cls.push('folio');
    if (/margin-left:\s*-\d+mm/.test(st) && /float:\s*left/.test(st)) cls.push('side');
    if (/(^|;)\s*width:\s*[\d.]+mm/.test(st) && tag !== 'img' && tag !== 'svg') cls.push('w-mm');
    if (/(^|;)\s*height:\s*[\d.]+(px|mm)/.test(st) && !['img', 'svg'].includes(tag) && !cls.includes('folio')) cls.push('h-fix');
    if (/width:\s*200%/.test(st)) cls.push('spread-img');
    if (cls.length) el.setAttribute('class', [el.getAttribute('class'), ...cls].filter(Boolean).join(' '));
  }

  // immagini → WebP + srcset
  for (const img of section.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    const info = imgInfo[src];
    if (!info) continue;
    if (info.svg) { img.setAttribute('src', info.svg); continue; }
    const largest = info.widths[info.widths.length - 1];
    img.setAttribute('src', `img/${info.base}-${info.widths.includes(1280) ? 1280 : largest}.webp`);
    img.setAttribute('srcset', info.widths.map((w) => `img/${info.base}-${w}.webp ${w}w`).join(', '));
    const inSpread = img.parentNode?.classList?.contains('spread-img');
    const isPhoto = /\.jpe?g$/i.test(src);
    img.setAttribute('sizes', inSpread ? '(max-aspect-ratio: 1/1) 150vh, 100vw' : isPhoto ? '(max-width: 760px) 100vw, 50vw' : '(max-width: 760px) 60vw, 30vw');
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
    img.setAttribute('width', String(info.w));
    img.setAttribute('height', String(info.h));
    if (isPhoto) {
      img.setAttribute('data-zoom', `img/${info.base}-${largest}.webp`);
      img.setAttribute('data-rise', '');
      if (inSpread || /object-fit:\s*cover/.test(img.getAttribute('style') || '')) img.setAttribute('data-parallax', '');
    }
  }

  // numeri di nota in apice → link al foglietto (stesso testo)
  for (const sup of section.querySelectorAll('sup')) {
    const n = norm(sup.textContent);
    if (notes[n]) sup.innerHTML = `<a class="note-ref" href="#nota-${n}" data-note="${n}" aria-label="Nota ${n}">${n}</a>`;
  }

  // rimandi «p. 85» → link alla pagina (stesso testo)
  walkText(section, (t) => {
    const raw = t.rawText;
    if (!/\bp\.\s?\d{1,3}\b/.test(raw)) return;
    replaceText(t, raw.replace(/\b(p\.\s?(\d{1,3}))\b/g, '<a class="xref" href="#p-$2" data-goto="$2">$1</a>'));
  }, (el) => ['a', 'sup'].includes(el.tagName.toLowerCase()));

  // righe dell'Indice → link
  if (p.index === 3) {
    section.querySelectorAll('div[style*="grid-template-columns: 1fr 12mm"]').forEach((row) => {
      const kids = row.childNodes.filter((n) => n instanceof HTMLElement);
      const num = norm(kids[kids.length - 1].textContent);
      if (/^\d+$/.test(num)) {
        row.setAttribute('data-goto', num);
        row.setAttribute('class', 'toc-row');
        row.setAttribute('role', 'link');
        row.setAttribute('tabindex', '0');
      }
    });
  }

  // termini del glossario: prima occorrenza per pagina, solo nei paragrafi di testo
  const seen = new Set();
  for (const para of section.querySelectorAll('p')) {
    // solo testo corrente: niente copertine, titoli e sommari in corpo grande
    const size = parseFloat((para.closest('[style*="--n"]')?.getAttribute('style') || '').match(/--n:\s*([\d.]+)/)?.[1] || '12');
    if (size > 13) continue;
    walkText(para, (t) => {
      let raw = t.rawText;
      for (const g of glossary) {
        if (seen.has(g.id)) continue;
        const rx = GLOSS_RX[g.term];
        if (!rx) continue;
        const m = raw.match(rx);
        if (!m) continue;
        seen.add(g.id);
        const before = raw.slice(0, m.index);
        const after = raw.slice(m.index + m[0].length);
        raw = `${before}<span class="gloss" data-gloss="${g.id}" tabindex="0" role="button">${m[0]}</span>${after}`;
      }
      if (raw !== t.rawText) replaceText(t, raw);
    }, (el) => ['a', 'sup'].includes(el.tagName.toLowerCase()) || /\b(gloss|side)\b/.test(el.getAttribute('class') || ''));
  }

  // riquadri interattivi ●
  section.querySelectorAll('div').forEach((d) => {
    const first = d.childNodes.find((n) => n instanceof HTMLElement);
    const RIQ = { 5: 'spazio-di-mezzo', 124: 'ultima-cosa' };
    if (first && /^● Riquadro interattivo/.test(norm(first.textContent)) && RIQ[p.index]) {
      d.setAttribute('data-riquadro', RIQ[p.index]);
      d.setAttribute('class', [d.getAttribute('class'), 'riquadro'].filter(Boolean).join(' '));
    }
  });

  // gioco «Unite i puntini»
  if (/unisci i puntini/i.test(p.label)) {
    const panel = section.querySelector('div[style*="position: relative"][style*="border: 1.5px"]');
    panel.setAttribute('data-game', 'dots');
    panel.querySelectorAll('div[style*="position: absolute"]').forEach((d) => {
      const st = d.getAttribute('style');
      const x = st.match(/left:\s*([\d.]+)%/)?.[1];
      const y = st.match(/top:\s*([\d.]+)%/)?.[1];
      const n = norm(d.textContent);
      if (x && y && /^\d+$/.test(n)) {
        d.setAttribute('class', 'dot');
        d.setAttribute('data-n', n);
        d.setAttribute('data-x', x);
        d.setAttribute('data-y', y);
      }
    });
  }

  const st = (el) => el.getAttribute('style') || '';
  const addClass = (el, c) => el.setAttribute('class', [el.getAttribute('class'), c].filter(Boolean).join(' '));
  const kids = (el) => el.childNodes.filter((n) => n instanceof HTMLElement);
  const idx = p.index;

  // «Ora diamo i numeri» e numeri delle edicole: cifre che contano all'ingresso
  if ([20, 88].includes(idx)) {
    section.querySelectorAll('div').forEach((d) => {
      const n = parseFloat(st(d).match(/--n:\s*([\d.]+)px/)?.[1] || 0);
      if (n >= 30 && kids(d).length === 0 && /^[+]?[\d.,]+[kK]?\+?$/.test(norm(d.textContent))) d.setAttribute('data-count', '');
    });
  }
  // roadmap e cronologia: righe che si disegnano
  if ([21, 126, 127, 128].includes(idx)) {
    section.querySelectorAll('div[style*="grid-template-columns: 14mm 30mm 1fr"], div[style*="grid-template-columns: 34mm 1fr"]').forEach((r, i) => {
      addClass(r, 'tl-row');
      r.setAttribute('style', `${st(r)} --i: ${i};`);
    });
  }
  // righe vuote su cui scrivere (giochi di disturbo, baffi)
  let lineN = 0;
  section.querySelectorAll('div, span').forEach((d) => {
    if (norm(d.textContent) === '' && kids(d).length === 0 && /border-bottom:\s*0\.5px solid/.test(st(d)) && /height:/.test(st(d))) {
      d.setAttribute('data-line', `${idx}-${++lineN}`);
    }
  });
  // fogli da disegnare
  if ([47, 82, 121].includes(idx)) {
    const box = section.querySelectorAll('div').find((d) => /flex:\s*1 1 0%/.test(st(d)) && /border:\s*1\.5px/.test(st(d)));
    if (box) { box.setAttribute('data-sketch', String(idx)); if (idx === 82) box.setAttribute('data-stamps', '✕○'); }
  }
  // «Muovete il dito»
  if (idx === 120) section.querySelector('div[style*="flex: 1 1 0%"][style*="position: relative"]')?.setAttribute('data-game', 'rings');
  // Appunti: due fogli su cui scrivere
  if (idx === 125) {
    section.querySelectorAll('div').filter((d) => /flex:\s*1 1 0%/.test(st(d)) && /border:\s*1\.5px/.test(st(d)))
      .forEach((d, i) => d.setAttribute('data-write', i === 0 ? 'lasciato-andare' : 'con-chi'));
  }
  // Il tabellone
  if (idx === 118) {
    const grid = section.querySelector('div[style*="grid-template-columns: repeat(5, 1fr)"]');
    grid.setAttribute('data-game', 'board');
    kids(grid).forEach((c) => {
      const n = norm(kids(c)[0]?.textContent || '');
      const s2 = st(c);
      const kind = /border-radius:\s*50%/.test(s2) ? 'checkpoint' : /rgb\(204, 34, 32\)/.test(s2) ? 'imprevisto' : /rgb\(255, 221, 0\)/.test(s2) ? 'oracolo' : 'casella';
      c.setAttribute('data-cell', n);
      c.setAttribute('data-kind', kind);
    });
    const spacer = kids(section).find((d) => /^flex:\s*1 1 0%;?\s*$/.test(st(d).trim()));
    spacer?.setAttribute('data-board-dock', '');
  }
  // I baffi: caselle su cui incollarli e baffi da staccare
  if (idx === 31 || idx === 32) {
    const grid = section.querySelector('div[style*="grid-template-rows: repeat(5, 1fr)"]');
    grid.setAttribute('data-game', 'baffi');
    kids(grid).forEach((c, i) => c.setAttribute('data-baffo-cell', `${idx}-${i + 1}`));
  }
  if (idx === 33) {
    const grid = section.querySelector('div[style*="grid-template-rows: repeat(5, 1fr)"]');
    grid.setAttribute('data-game', 'baffi-source');
    kids(grid).forEach((c, i) => { const svg = c.querySelector('svg'); if (svg) svg.setAttribute('data-baffo', String(i + 1)); });
  }

  section.setAttribute('id', p.page != null ? `p-${p.page}` : p.index === 0 ? 'copertina' : 'quarta');
  section.setAttribute('data-index', String(p.index));
  section.setAttribute('lang', 'it');
  return section.outerHTML;
}

// ---------- esecuzione ----------
const imgInfo = {};
for (const i of include) {
  for (const im of pages[i].images) usedImages.add(im.src);
  for (const m of pages[i].html.matchAll(SLOT_RE)) usedImages.add(m[1]);
}
let done = 0;
for (const src of usedImages) {
  imgInfo[src] = await convertImage(src);
  done++;
}
console.log(`immagini: ${done} pronte in public/img`);

const out = [];
const errors = [];
for (const i of include) {
  const p = renumbered(pages[i]);
  const html = transformPage(p, imgInfo);
  // VERIFICA: il testo deve restare identico all'originale
  const before = textOf(p.html);
  const after = textOf(html);
  if (before !== after) errors.push(`pagina ${i} (${p.label}): testo alterato\n  prima: ${before.slice(0, 200)}\n  dopo:  ${after.slice(0, 200)}`);
  const noFolio = parse(html);
  noFolio.querySelectorAll('.pgnum').forEach((n) => n.set_content(''));
  if (flat(noFolio.textContent) !== flat(p.text)) {
    // pages.json.text è innerText (con maiuscole da CSS): confronto senza spazi e maiuscole
    errors.push(`pagina ${i} (${p.label}): non coincide con pages.json.text`);
  }
  const kind = /doppia sx/.test(p.label) ? 'spread-l' : /doppia dx/.test(p.label) ? 'spread-r' : /unisci i puntini/i.test(p.label) ? 'game' : 'page';
  const color = (p.html.match(/<section[^>]*style="[^"]*?;\s*color:\s*(rgb\([^)]+\))/) || [])[1] || 'rgb(0, 0, 0)';
  // sfondo trasparente con sfumatura (p. 125): il colore di mezzo della sfumatura riempie lo schermo
  let bg = p.background;
  if (/rgba\([^)]*,\s*0\)/.test(bg)) {
    const stops = (p.html.match(/<section[^>]*style="[^"]*linear-gradient\(([^;"]*)/) || [])[1]?.match(/rgb\([^)]*\)/g);
    if (stops?.length) bg = stops[Math.floor(stops.length / 2)];
  }
  out.push({ index: p.index, page: p.page, label: p.label, chapter: chapterOf[p.index], bg, ink: color, kind, html });
}
if (errors.length) {
  console.error('\n✖ VERIFICA TESTO FALLITA\n' + errors.join('\n'));
  process.exit(1);
}
console.log(`testo: ${out.length} pagine identiche all'originale ✓`);

// font self-hosted, con i nomi usati negli stili inline del libro
const FONT_DIR = path.join(PUB, 'fonts');
fs.mkdirSync(FONT_DIR, { recursive: true });
const fontFiles = [
  ['@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-normal.woff2', 'bodoni-latin.woff2'],
  ['@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-ext-opsz-normal.woff2', 'bodoni-latin-ext.woff2'],
  ['@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-opsz-italic.woff2', 'bodoni-latin-italic.woff2'],
  ['@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-ext-opsz-italic.woff2', 'bodoni-latin-ext-italic.woff2'],
  ['@fontsource/archivo/files/archivo-latin-400-normal.woff2', 'archivo-400.woff2'],
  ['@fontsource/archivo/files/archivo-latin-600-normal.woff2', 'archivo-600.woff2'],
  ['@fontsource/archivo/files/archivo-latin-700-normal.woff2', 'archivo-700.woff2'],
  ['@fontsource/archivo/files/archivo-latin-ext-700-normal.woff2', 'archivo-ext-700.woff2'],
];
for (const [from, to] of fontFiles) fs.copyFileSync(path.join(ROOT, 'node_modules', from), path.join(FONT_DIR, to));

// PDF
// nome del file scaricato: titolo, autrice, editore, anno e licenza d'uso
const pdfDst = path.join(PUB, 'Utopie-Situate_Azzurra-M-Galeota_Pessoa-Luna-Park-2026_CC-BY-4.0.pdf');
const pdfSrc = path.join(ROOT, 'pdf/utopie-situate-web.pdf');
// ricopia se il PDF sorgente è cambiato (dimensione o data diverse)
const same = fs.existsSync(pdfDst) && ((a, b) => a.size === b.size && a.mtimeMs <= b.mtimeMs)(fs.statSync(pdfSrc), fs.statSync(pdfDst));
if (!same) fs.copyFileSync(pdfSrc, pdfDst);

fs.writeFileSync(path.join(OUT_GEN, 'pages.html'), out.map((p) => p.html).join('\n'));
fs.writeFileSync(path.join(OUT_GEN, 'book.json'), JSON.stringify({
  prototype: !ALL,
  pages: out.map(({ html, ...meta }) => meta),
  chapters: chapterList,
  notes,
  glossary,
}, null, 1));
console.log('scritto src/generated/pages.html e book.json');
