// Movimenti con misura: i numeri che contano, le righe che si disegnano.
const html = document.documentElement;
const motion = () => html.classList.contains('anim');

function parse(t) {
  const m = t.match(/^([+]?)([\d.,]+)([kK]?\+?)$/);
  if (!m) return null;
  const grouped = /\.\d{3}$/.test(m[2]);
  const value = parseFloat(grouped ? m[2].replace(/\./g, '') : m[2].replace(',', '.'));
  return { pre: m[1], value, post: m[3], grouped };
}

function count(el) {
  const final = el.dataset.final ?? (el.dataset.final = el.textContent);
  const p = parse(final);
  if (!p || !motion()) return;
  cancelAnimationFrame(el._raf);
  el.setAttribute('aria-label', final);
  const t0 = performance.now(), dur = 1300 + Math.min(900, p.value / 200);
  const fmt = (v) => (p.grouped ? Math.round(v).toLocaleString('it-IT') : String(Math.round(v)));
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - k, 3);
    if (k < 1) { el.textContent = `${p.pre}${fmt(p.value * e)}${p.post}`; el._raf = requestAnimationFrame(step); }
    else { el.textContent = final; el.removeAttribute('aria-label'); }
  };
  el._raf = requestAnimationFrame(step);
}

export function initEffects() {
  document.addEventListener('pagein', (e) => {
    e.target.querySelectorAll('[data-count]').forEach((el, i) => setTimeout(() => count(el), 200 + i * 70));
  });
  // nella vista testo le righe della cronologia si disegnano una alla volta, scorrendo
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('drawn'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.tl-row').forEach((r) => io.observe(r));
}
