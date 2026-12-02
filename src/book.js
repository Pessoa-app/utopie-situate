// Impaginazione, modalità di lettura e pagina che gira.
import data from './generated/book.json';

const PW = 661.42, PH = 925.98;
const html = document.documentElement;
const reduced = () => !html.classList.contains('anim');
const wait = (anim) => new Promise((r) => { anim.onfinish = r; anim.oncancel = r; });

export function pickMode(vw, vh, pref) {
  if (pref === 'flow') return 'flow';
  const min = pref === 'page' ? 0.45 : 0.7;
  const sSp = Math.min(vw / (2 * PW), (vh * 0.97) / PH);
  const sSi = Math.min((vw * 0.97) / PW, (vh * 0.97) / PH);
  if (vw >= vh * 1.05 && sSp >= min) return 'spread';
  if (sSi >= min) return 'single';
  return 'flow';
}

export function createBook({ onChange }) {
  const bookEl = document.getElementById('book');
  const meta = data.pages;
  let pref = 'auto';
  try { pref = localStorage.getItem('us:view') || 'auto'; } catch (e) { /* storage non disponibile */ }

  // ── avvolge ogni pagina in un pannello a tutto schermo ──
  const sections = [...bookEl.querySelectorAll('section.page')];
  const panels = sections.map((sec, k) => {
    const m = meta[k];
    const panel = document.createElement('div');
    panel.className = `panel k-${m.kind}`;
    panel.style.setProperty('--bg', m.bg);
    panel.dataset.k = k;
    const box = document.createElement('div');
    box.className = 'pagebox';
    sec.replaceWith(panel);
    box.appendChild(sec);
    panel.appendChild(box);
    sec.classList.add(`k-${m.kind}`);
    sec.querySelectorAll('[data-rise]').forEach((el, i) => el.style.setProperty('--d', `${120 + i * 110}ms`));
    if (m.kind === 'spread-l') {
      const hint = document.createElement('div');
      hint.className = 'spread-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.textContent = '⟷ scorri';
      sec.appendChild(hint);
      sec.querySelector('.spread-img')?.addEventListener('scroll', () => (hint.style.opacity = 0), { once: true, passive: true });
    }
    return panel;
  });

  let mode = 'flow';
  let views = [];
  let cur = 0;
  let busy = false;

  function buildViews() {
    if (mode === 'flow') return meta.map((m, k) => [k]).filter(([k]) => meta[k].kind !== 'spread-r');
    if (mode === 'single') return meta.map((m, k) => [k]);
    const v = [];
    for (let k = 0; k < meta.length;) {
      const m = meta[k], n = meta[k + 1];
      if (m.page != null && m.page % 2 === 0 && n && n.page === m.page + 1) { v.push([k, k + 1]); k += 2; }
      else { v.push([k]); k += 1; }
    }
    return v;
  }
  const viewOf = (k) => Math.max(0, views.findIndex((v) => v.includes(k)));

  // ── posizionamento ──
  const POS = ['pos-l', 'pos-r', 'pos-c', 'al-l', 'al-r', 'al-c', 'show', 'face-back', 'x'];
  function place(view, z = '') {
    const [a, b] = view;
    if (b !== undefined) {
      setPos(panels[a], 'pos-l', 'al-l', z);
      setPos(panels[b], 'pos-r', 'al-r', z);
    } else setPos(panels[a], 'pos-c', 'al-c', z);
  }
  function setPos(p, pos, al, z) {
    p.classList.remove(...POS);
    p.classList.add(pos, al, 'show');
    p.style.zIndex = z;
  }
  function hide(view) { view.forEach((k) => { panels[k].classList.remove(...POS); panels[k].style.zIndex = ''; }); }
  function home(p) { if (p.parentNode !== bookEl) bookEl.appendChild(p); }

  function markIn(view) {
    panels.forEach((p, k) => { if (!view.includes(k)) p.classList.remove('in'); });
    requestAnimationFrame(() => requestAnimationFrame(() => view.forEach((k) => {
      panels[k].classList.add('in');
      panels[k].dispatchEvent(new CustomEvent('pagein', { bubbles: true }));
    })));
  }
  function preload(vi) {
    for (let d = -2; d <= 3; d++) (views[vi + d] || []).forEach((k) => panels[k].querySelectorAll('img[loading="lazy"]').forEach((im) => (im.loading = 'eager')));
  }

  // ── scala ──
  function measure() {
    const vw = innerWidth, vh = innerHeight;
    let s = 1;
    // un margine intorno al volume, così i bordi del libro restano visibili
    if (mode === 'spread') s = Math.min((vw * 0.92) / (2 * PW), (vh * 0.86) / PH);
    else if (mode === 'single') s = Math.min((vw * 0.9) / PW, (vh * 0.86) / PH);
    html.style.setProperty('--s', s.toFixed(4));
    const col = Math.min(vw, 720) - 44;
    html.style.setProperty('--down', (col / (PW - 98.3)).toFixed(4));
    fitHeadings();
  }
  function fitHeadings() {
    bookEl.querySelectorAll('[data-rise]:not(img)').forEach((el) => {
      el.style.removeProperty('--fit');
      if (mode !== 'flow') return;
      const sw = el.scrollWidth, cw = el.clientWidth;
      if (cw && sw > cw + 1) el.style.setProperty('--fit', ((cw / sw) * 0.98).toFixed(3));
    });
  }

  // ── cambio di modalità ──
  function setMode(next, keepK) {
    mode = next;
    html.classList.remove('m-flow', 'm-single', 'm-spread', 'm-book');
    html.classList.add(`m-${mode}`);
    if (mode !== 'flow') html.classList.add('m-book');
    panels.forEach((p) => { home(p); p.classList.remove(...POS, 'in'); p.style.zIndex = ''; });
    panels.forEach((p) => bookEl.appendChild(p)); // ordine originale
    views = buildViews();
    measure();
    cur = viewOf(keepK ?? 0);
    if (mode === 'flow') {
      panels.forEach((p) => p.classList.add('show'));
      requestAnimationFrame(() => panels[views[cur][0]].scrollIntoView({ behavior: 'instant', block: 'start' }));
      observeFlow();
    } else {
      unobserveFlow();
      place(views[cur]);
      markIn(views[cur]);
      preload(cur);
    }
    emit();
  }

  function emit() { onChange?.({ mode, view: views[cur], k: views[cur][0], index: cur, total: views.length, meta }); }

  // ── transizioni ──
  async function flipLeaf(from, to, dir) {
    const [A, B] = from.map((k) => panels[k]);
    const [C, D] = to.map((k) => panels[k]);
    const leaf = document.createElement('div');
    leaf.className = `leaf ${dir > 0 ? 'fwd' : 'back'}`;
    let front, back;
    if (dir > 0) { setPos(D, 'pos-r', 'al-r', 1); front = B; back = C; setPos(front, 'x', 'al-r', ''); setPos(back, 'x', 'al-l', ''); }
    else { setPos(C, 'pos-l', 'al-l', 1); front = A; back = D; setPos(front, 'x', 'al-l', ''); setPos(back, 'x', 'al-r', ''); }
    back.classList.add('face-back');
    leaf.append(front, back);
    bookEl.appendChild(leaf);
    markIn(to);
    const deg = dir > 0 ? -180 : 180;
    const opts = { duration: 950, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'forwards' };
    const a = leaf.animate([{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${deg * 0.5}deg) translateZ(30px)`, offset: 0.5 }, { transform: `rotateY(${deg}deg)` }], opts);
    [front, back].forEach((f) => f.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { ...opts, pseudoElement: '::after' }));
    front.style.setProperty('--shade', 1); back.style.setProperty('--shade', 1);
    await wait(a);
    [front, back].forEach((f) => { f.style.removeProperty('--shade'); home(f); });
    leaf.remove();
    hide(from);
    place(to);
  }

  async function peel(from, to, dir, jump) {
    const wrap = document.createElement('div');
    wrap.className = 'panel peel show';
    wrap.style.cssText = 'left:0;width:100%;background:transparent;contain:none';
    const top = dir > 0 || jump ? from : to;
    const under = top === from ? to : from;
    place(under, 1);
    top.forEach((k) => { wrap.appendChild(panels[k]); });
    place(top);
    bookEl.appendChild(wrap);
    markIn(to);
    wrap.style.setProperty('--shade', 1);
    const opts = { duration: jump ? 420 : 820, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'forwards' };
    let a;
    if (jump) a = wrap.animate([{ opacity: 1 }, { opacity: 0 }], opts);
    else {
      const out = [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: 'rotateY(-70deg)', opacity: 1, offset: 0.75 }, { transform: 'rotateY(-96deg)', opacity: 0 }];
      a = wrap.animate(dir > 0 ? out : [...out].reverse(), opts);
      wrap.animate([{ opacity: 0 }, { opacity: 1 }], { ...opts, pseudoElement: '::after', direction: dir > 0 ? 'normal' : 'reverse' });
    }
    await wait(a);
    top.forEach((k) => home(panels[k]));
    wrap.remove();
    hide(from);
    place(to);
  }

  let queued = null;
  async function go(vi, { animate = true, jump = false } = {}) {
    if (!Number.isFinite(vi) || !views.length) return;
    if (mode === 'flow') {
      vi = Math.max(0, Math.min(views.length - 1, vi));
      panels[views[vi][0]].scrollIntoView({ behavior: reduced() || !animate ? 'instant' : 'smooth', block: 'start' });
      return;
    }
    if (busy) { if (jump) queued = vi; return; } // un salto chiesto durante la girata si fa subito dopo
    if (vi === cur || vi < 0 || vi >= views.length) return;
    busy = true;
    const from = views[cur], to = views[vi], dir = vi > cur ? 1 : -1;
    preload(vi);
    try {
      if (!animate || reduced()) { hide(from); place(to); markIn(to); }
      else if (Math.abs(vi - cur) > 1) await peel(from, to, dir, true);
      else if (mode === 'spread' && from.length === 2 && to.length === 2) await flipLeaf(from, to, dir);
      else await peel(from, to, dir, false);
    } finally {
      cur = vi;
      busy = false;
      emit();
    }
    if (queued != null) { const q = queued; queued = null; go(q, { jump: true }); }
  }

  // ── modalità testo: pagina corrente dallo scroll ──
  let io = null, onScroll = null;
  function observeFlow() {
    io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting && !e.target.classList.contains('in')) {
        e.target.classList.add('in');
        e.target.dispatchEvent(new CustomEvent('pagein', { bubbles: true }));
      }
    }), { threshold: 0.12 });
    panels.forEach((p) => io.observe(p));
    let raf = 0;
    onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const line = innerHeight * 0.4;
        const vi = views.findIndex(([k]) => { const r = panels[k].getBoundingClientRect(); return r.top <= line && r.bottom > line; });
        if (vi >= 0 && vi !== cur) { cur = vi; emit(); }
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
  }
  function unobserveFlow() {
    io?.disconnect(); io = null;
    if (onScroll) removeEventListener('scroll', onScroll);
    onScroll = null;
  }

  // ── comandi ──
  const api = {
    get mode() { return mode; },
    get pref() { return pref; },
    get view() { return views[cur]; },
    get busy() { return busy; },
    panels, meta,
    next: () => go(cur + 1),
    prev: () => go(cur - 1),
    first: () => go(0),
    last: () => go(views.length - 1),
    gotoK: (k, o) => go(viewOf(k), { jump: true, ...o }),
    hasK: (k) => k >= 0 && k < meta.length,
    setPref(p) {
      pref = p;
      try { localStorage.setItem('us:view', p); } catch (e) { /* ignora */ }
      const k = views[cur][0];
      setMode(pickMode(innerWidth, innerHeight, pref), k);
    },
    init(startK) {
      const initial = ['flow', 'single', 'spread'].find((m) => html.classList.contains(`m-${m}`)) || 'flow';
      setMode(initial, startK);
      let t;
      addEventListener('resize', () => {
        clearTimeout(t);
        t = setTimeout(() => {
          const next = pickMode(innerWidth, innerHeight, pref);
          if (next !== mode) setMode(next, views[cur][0]);
          else { measure(); if (mode === 'flow') emit(); }
        }, 120);
      });
      document.fonts?.ready.then(fitHeadings);
    },
  };
  return api;
}
