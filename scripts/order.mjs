// Unico scostamento dall'ordine di content/pages.json, chiesto dall'autrice:
// «Dopo» (Angri, indice 18) va subito dopo «Prima» (indice 14), così le due pagine
// sono affiancate nella doppia pagina 14–15. Le pagine del cantiere scalano di uno.
// Cambia solo il numero di pagina stampato nel piede (.pgnum); il testo resta identico.
export const MOVES = [{ from: 18, after: 14 }];
export const RENUMBER = { 18: 15, 15: 16, 16: 17, 17: 18 }; // indice in pages.json → nuovo numero di pagina

export function orderOf(indices) {
  const list = [...indices];
  for (const { from, after } of MOVES) {
    if (!list.includes(from) || !list.includes(after)) continue;
    list.splice(list.indexOf(from), 1);
    list.splice(list.indexOf(after) + 1, 0, from);
  }
  return list;
}

// la pagina come va pubblicata: numero e folio aggiornati, nient'altro
export function renumbered(p) {
  const n = RENUMBER[p.index];
  if (n == null) return p;
  const html = p.html.replace(/(<span[^>]*class="pgnum"[^>]*>)\d+(<\/span>)/, `$1${n}$2`);
  if (html === p.html) throw new Error(`pagina ${p.index}: folio non trovato`);
  return { ...p, page: n, html };
}
