// Copertina: il cursore invita ad aprire il libro.
// Mouse (modalità libro): un disco nero con l'anello «Leggi · Sfoglia» intorno a «›»; clic = gira la pagina.
// Touch, telefono o mouse fermo: una riga discreta in basso. Niente di tutto questo fuori dalla copertina.
export function initCoverCursor(book) {
  const html = document.documentElement;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = () => !html.classList.contains('anim');
  const bookEl = document.getElementById('book');

  // ── disco ──
  const cur = document.createElement('div');
  cur.className = 'cover-cur';
  cur.setAttribute('aria-hidden', 'true');
  const ring = 'Leggi · Sfoglia · Leggi · Sfoglia · ';
  cur.innerHTML = `<div class="cc-disc">
    <svg class="cc-ring" viewBox="0 0 100 100"><defs><path id="cc-path" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0"/></defs>
      <text><textPath href="#cc-path" textLength="231" lengthAdjust="spacing">${ring}</textPath></text></svg>
    <span class="cc-arrow">›</span></div>`;
  document.body.appendChild(cur);

  // ── riga per touch / tastiera ──
  const hint = document.createElement('div');
  hint.className = 'cover-hint';
  hint.setAttribute('aria-hidden', 'true');
  document.body.appendChild(hint);

  let onCover = false, mode = 'flow', moved = false;
  let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, raf = 0;

  function hintText() {
    if (mode === 'flow') return '<span>Scorri per leggere</span><i class="ch-line"></i>';
    if (!fine.matches) return '<span>Scorri per sfogliare</span><i class="ch-line ch-side"></i>';
    return '<span>Clic o <kbd>→</kbd> per sfogliare</span>';
  }

  function sync() {
    const active = onCover && mode !== 'flow' && fine.matches;
    html.classList.toggle('on-cover', onCover);
    html.classList.toggle('cover-cur-on', active && moved);
    hint.innerHTML = hintText();
    hint.classList.toggle('show', onCover && !(active && moved) && !(mode === 'flow' && scrollY > 40));
  }

  function loop() {
    const k = reduced() ? 1 : 0.2;
    x += (tx - x) * k; y += (ty - y) * k;
    cur.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.3 ? requestAnimationFrame(loop) : 0;
  }

  const away = (on) => { cur.classList.toggle('away', on); html.classList.toggle('cc-away', on); };
  function track(e) {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    if (!moved) { moved = true; x = tx; y = ty; sync(); }
    // sopra i comandi dell'interfaccia il disco si ritira e torna il cursore normale
    away(!!e.target.closest?.('#chrome .ch, #chrome .edge, #toc, .sheet, .scrim'));
    if (!raf) raf = requestAnimationFrame(loop);
  }
  addEventListener('pointermove', track, { passive: true });
  html.addEventListener('mouseleave', () => away(true));
  addEventListener('pointerdown', (e) => { track(e); if (e.pointerType === 'mouse') cur.classList.add('press'); }, { passive: true });
  addEventListener('pointerup', () => cur.classList.remove('press'), { passive: true });
  addEventListener('scroll', () => { if (onCover && mode === 'flow') sync(); }, { passive: true });
  fine.addEventListener?.('change', sync);

  bookEl.addEventListener('click', (e) => {
    if (!onCover || mode === 'flow' || e.target.closest('a, button, [data-zoom]')) return;
    book.next();
  });

  return {
    update({ mode: m, view }) {
      mode = m;
      onCover = view[0] === 0;
      sync();
    },
  };
}
