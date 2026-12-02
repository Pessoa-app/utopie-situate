// Dopo la build: una piccola pagina per ogni capitolo (titolo, descrizione, Open Graph)
// che porta subito al punto giusto del libro, più sitemap.xml e robots.txt.
// Le descrizioni sono il primo paragrafo del capitolo, parola per parola (tagliato con «…»).
import fs from 'node:fs';
import path from 'node:path';

const SITE = (process.env.SITE_URL || 'https://utopiesituate.collettivopessoa.it').replace(/\/$/, '');
const book = JSON.parse(fs.readFileSync('src/generated/book.json', 'utf8'));
const pages = JSON.parse(fs.readFileSync('content/pages.json', 'utf8'));
const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (h) => h.replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, '’').replace(/\s+/g, ' ').trim();
const cut = (t, n = 158) => (t.length <= n ? t : `${t.slice(0, t.lastIndexOf(' ', n - 1))} …`);

function firstParagraph(ch) {
  for (const idx of ch.pages) {
    const html = pages[idx]?.html || '';
    for (const m of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
      const t = plain(m[1]);
      if (t.length >= 70 && !/^▣/.test(t)) return t;
    }
  }
  return '';
}

const DEFAULT_DESC = 'Piccole utopie situate e giochi a tempo nello spazio pubblico. Quattro edizioni di una design jam urbana firmata Pessoa Luna Park.';
const urls = [`${SITE}/`];
for (const ch of book.chapters) {
  if (ch.slug === 'copertina') continue;
  const title = `${ch.title} · Utopie Situate`;
  const desc = cut(firstParagraph(ch) || DEFAULT_DESC);
  const dir = path.join('dist', ch.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/${ch.slug}/">
<meta property="og:type" content="book">
<meta property="og:site_name" content="Utopie Situate — Pessoa Luna Park">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/${ch.slug}/">
<meta property="og:image" content="${SITE}/og-copertina.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="it_IT">
<meta name="twitter:card" content="summary_large_image">
<link rel="license" href="https://creativecommons.org/licenses/by/4.0/legalcode.it">
<meta name="theme-color" content="#FFDD00">
<meta http-equiv="refresh" content="0; url=../#${ch.slug}">
<script>location.replace('../#${ch.slug}');</script>
<style>body{margin:0;background:#FFDD00;color:#000;font:400 20px/1.3 Georgia,serif;padding:13vw 8vw}a{color:inherit}</style>
</head>
<body>
<p><a href="../#${ch.slug}">${esc(ch.title)}</a> — Utopie Situate, Pessoa Luna Park.</p>
</body>
</html>
`);
  urls.push(`${SITE}/${ch.slug}/`);
}
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

// Open Graph della pagina principale con indirizzo assoluto
const idx = 'dist/index.html';
let h = fs.readFileSync(idx, 'utf8');
if (!h.includes('og:image')) {
  h = h.replace('<meta property="og:locale" content="it_IT">', `<meta property="og:locale" content="it_IT">
<meta property="og:url" content="${SITE}/">
<meta property="og:image" content="${SITE}/og-copertina.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Copertina di Utopie Situate">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}/">`);
  fs.writeFileSync(idx, h);
}
console.log(`seo: ${urls.length - 1} pagine di capitolo, sitemap.xml e robots.txt per ${SITE}`);
