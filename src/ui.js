// Interfaccia discreta: indice, avanzamento, foglietti, lightbox, comandi.
import data from './generated/book.json';
import { store, SPAZIO as LS_SPAZIO, getSpazio, setSpazio, onSpazio, short } from './store.js';

const $ = (s, r = document) => r.querySelector(s);
const html = document.documentElement;

export function initUI(book) {
  const meta = data.pages;
  const chrome = $('#chrome');
  const live = $('#live');

  // ───────── router ─────────
  function kFromHash(hash) {
    const h = decodeURIComponent((hash || '').replace(/^#/, ''));
    if (!h) return null;
    let idx = null;
    if (h === 'copertina') idx = 0;
    else if (h === 'quarta') idx = 135;
    else if (/^p-\d+$/.test(h)) {
      const n = +h.slice(2);
      const k = meta.findIndex((m) => m.page === n);
      return k >= 0 ? k : { missing: `p. ${n}` };
    } else {
      const ch = data.chapters.find((c) => c.slug === h);
      if (ch) idx = ch.start; else return null;
    }
    const k = meta.findIndex((m) => m.index === idx);
    return k >= 0 ? k : { missing: h };
  }
  const idOf = (k) => (meta[k].page != null ? `p-${meta[k].page}` : meta[k].index === 0 ? 'copertina' : 'quarta');

  function goHash(hash, push) {
    const k = kFromHash(hash);
    if (k == null) return false;
    if (typeof k === 'object') { toast(`Questa pagina (${k.missing.replace(/-/g, ' ')}) non esiste.`); return true; }
    if (push) history.pushState(null, '', `#${idOf(k)}`);
    book.gotoK(k);
    return true;
  }
  addEventListener('popstate', () => goHash(location.hash, false));
  addEventListener('hashchange', () => goHash(location.hash, false));

  // ───────── aggiornamento a ogni cambio pagina ─────────
  function onChange({ mode, view }) {
    const [a, b] = view;
    const L = meta[a], R = meta[b ?? a];
    // nel libro i comandi stanno sul fondo neutro intorno alle pagine: sempre neri
    const desk = mode !== 'flow';
    chrome.style.setProperty('--ink-l', desk ? '#000' : L.ink);
    chrome.style.setProperty('--ink-r', desk ? '#000' : R.ink);
    chrome.style.setProperty('--bar', R.bg);
    const label = (m) => (m.page != null ? m.page : m.index === 0 ? 'Copertina' : 'Quarta');
    const txt = b != null ? `p. ${L.page}–${R.page}` : L.page != null ? `p. ${L.page}` : label(L);
    $('#pgnum').textContent = txt;
    const p = Math.min(1, a / (meta.length - 1));
    $('#progress').style.setProperty('--p', p.toFixed(4));
    $('#progress').setAttribute('aria-valuenow', Math.round(p * 100));
    const ch = data.chapters[L.chapter];
    document.title = L.index === 0 ? 'Utopie Situate — Pessoa Luna Park' : `${ch.title.replace(/^Copertina e pagine iniziali$/, L.label)} · Utopie Situate`;
    const id = idOf(a);
    if (location.hash !== `#${id}`) history.replaceState(null, '', `#${id}`);
    $('.edge.prev').disabled = book.view[0] === 0;
    $('.edge.next').disabled = book.view[book.view.length - 1] === meta.length - 1;
    if (mode !== 'flow') live.textContent = `${txt} — ${L.label}`;
    tocCurrent(L.chapter);
    riqPlacers.forEach((f) => f());
    document.querySelector('meta[name="theme-color"]').content = desk ? '#E9E7E2' : L.bg;
  }

  // ───────── interfaccia che si ritira ─────────
  let idleT;
  function wake(ms = 2600) {
    chrome.classList.remove('idle');
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (!chrome.matches(':hover') && !chrome.contains(document.activeElement)) chrome.classList.add('idle'); }, ms);
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') wake(); }, { passive: true });
  addEventListener('pointerdown', () => wake(), { passive: true });
  chrome.addEventListener('focusin', () => wake(6000));
  let lastY = scrollY;
  addEventListener('scroll', () => {
    if (book.mode !== 'flow') return;
    if (scrollY < lastY - 6) wake(); else if (scrollY > lastY + 6) chrome.classList.add('idle');
    lastY = scrollY;
  }, { passive: true });

  // ───────── comandi: tastiera, rotellina, swipe ─────────
  const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeSheet(); closeLightbox(); closeToc(); return; }
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!$('#lightbox').hidden || $('#toc').classList.contains('open')) return;
    if (e.key === 'i' || e.key === 'I') { e.preventDefault(); openToc(); return; }
    const onButton = e.target.closest?.('button, [role="button"], a, [role="link"]');
    const flow = book.mode === 'flow';
    const fwd = ['ArrowRight', 'PageDown'].concat(flow ? [] : ['ArrowDown']);
    const bwd = ['ArrowLeft', 'PageUp'].concat(flow ? [] : ['ArrowUp']);
    if (!flow && e.key === ' ' && !onButton) { e.preventDefault(); e.shiftKey ? book.prev() : book.next(); }
    else if (fwd.includes(e.key)) { e.preventDefault(); book.next(); }
    else if (bwd.includes(e.key)) { e.preventDefault(); book.prev(); }
    else if (e.key === 'Home' && !flow) { e.preventDefault(); book.first(); }
    else if (e.key === 'End' && !flow) { e.preventDefault(); book.last(); }
    wake();
  });

  let acc = 0, lastWheel = 0, locked = false, unlockT;
  addEventListener('wheel', (e) => {
    if (book.mode === 'flow') return;
    if (e.target.closest('#toc, .sheet, #lightbox')) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 220) acc = 0;
    lastWheel = now;
    clearTimeout(unlockT);
    unlockT = setTimeout(() => (locked = false), 260);
    if (locked || book.busy) return;
    acc += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (Math.abs(acc) > 30) { acc > 0 ? book.next() : book.prev(); acc = 0; locked = true; }
  }, { passive: false });

  let sw = null;
  const bookEl = $('#book');
  bookEl.addEventListener('pointerdown', (e) => {
    if (book.mode === 'flow' || e.pointerType === 'mouse') return;
    if (e.target.closest('[data-game], [data-sketch], [data-baffo-cell], .board-dock, button, a, textarea, input, .gloss')) return;
    sw = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  bookEl.addEventListener('pointerup', (e) => {
    if (!sw) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y, dt = performance.now() - sw.t;
    sw = null;
    if (dt > 900) return;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) dx < 0 ? book.next() : book.prev();
    else if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.2) dy < 0 ? book.next() : book.prev();
  });
  bookEl.addEventListener('pointercancel', () => (sw = null));
  $('.edge.prev').addEventListener('click', () => book.prev());
  $('.edge.next').addEventListener('click', () => book.next());

  // ───────── clic dentro le pagine ─────────
  bookEl.addEventListener('click', (e) => {
    const note = e.target.closest('a.note-ref');
    if (note) { e.preventDefault(); openNote(note); return; }
    const g = e.target.closest('.gloss');
    if (g) { e.preventDefault(); pinned = true; openGloss(g); return; }
    const go = e.target.closest('[data-goto]');
    if (go) { e.preventDefault(); goHash(`#p-${go.dataset.goto}`, true); return; }
    const img = e.target.closest('img[data-zoom]');
    if (img) { openLightbox(img); }
  });
  bookEl.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest('.gloss, .toc-row');
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    t.click();
  });

  // ───────── indice ─────────
  const toc = $('#toc'), scrim = $('#scrim'), btnIndex = $('#btn-index');
  const list = $('.toc-list', toc);
  let tocBuilt = false;
  function buildToc() {
    if (tocBuilt) return;
    tocBuilt = true;
    data.chapters.forEach((c, i) => {
      const k = meta.findIndex((m) => m.index === c.start);
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${c.slug}`;
      a.dataset.ch = i;
      const first = pagesByIndex(c.start);
      a.innerHTML = `<span class="toc-thumb" aria-hidden="true"></span><span class="toc-t"></span><span class="toc-n">${first ?? ''}</span>`;
      $('.toc-t', a).textContent = c.title;
      if (k < 0) {
        a.classList.add('off');
        a.setAttribute('aria-disabled', 'true');
        a.tabIndex = -1;
        const s = document.createElement('span');
        s.className = 'toc-soon';
        s.textContent = '';
        $('.toc-t', a).appendChild(s);
      } else {
        const src = book.panels[k].querySelector('section.page');
        const clone = src.cloneNode(true);
        clone.removeAttribute('id');
        clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        clone.querySelectorAll('button, [data-ui]').forEach((n) => n.remove());
        clone.querySelectorAll('[tabindex], a').forEach((n) => n.setAttribute('tabindex', '-1'));
        clone.querySelectorAll('img').forEach((im) => { im.loading = 'lazy'; im.sizes = '120px'; });
        clone.style.transform = '';
        clone.setAttribute('inert', '');
        $('.toc-thumb', a).appendChild(clone);
      }
      a.addEventListener('click', (e) => {
        e.preventDefault();
        if (k < 0) return;
        closeToc();
        history.pushState(null, '', `#${c.slug}`);
        book.gotoK(k);
      });
      li.appendChild(a);
      list.appendChild(li);
    });
    toc.querySelectorAll('input[name="view"]').forEach((r) => {
      r.checked = r.value === book.pref;
      r.addEventListener('change', () => { book.setPref(r.value); });
    });
  }
  function pagesByIndex(idx) { const p = data.chapters && idx != null ? idx : null; return p === 0 ? '' : p; }
  function tocCurrent(ch) {
    list.querySelectorAll('a').forEach((a) => a.setAttribute('aria-current', String(+a.dataset.ch === ch)));
  }
  let lastFocus = null;
  function openToc() {
    buildToc();
    tocCurrent(meta[book.view[0]].chapter);
    lastFocus = document.activeElement;
    toc.hidden = false; scrim.hidden = false;
    requestAnimationFrame(() => { toc.classList.add('open'); scrim.classList.add('open'); });
    btnIndex.setAttribute('aria-expanded', 'true');
    setTimeout(() => (list.querySelector('a[aria-current="true"]') || $('.toc-close', toc)).focus({ preventScroll: false }), 60);
  }
  function closeToc() {
    if (toc.hidden) return;
    toc.classList.remove('open'); scrim.classList.remove('open');
    btnIndex.setAttribute('aria-expanded', 'false');
    setTimeout(() => { toc.hidden = true; scrim.hidden = true; }, 450);
    lastFocus?.focus?.({ preventScroll: true });
  }
  btnIndex.addEventListener('click', () => (toc.hidden ? openToc() : closeToc()));
  $('.toc-close', toc).addEventListener('click', closeToc);
  scrim.addEventListener('click', closeToc);
  toc.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...toc.querySelectorAll('a:not([tabindex="-1"]), button, input')].filter((n) => n.offsetParent);
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  // ───────── foglietti ─────────
  const sheet = $('#sheet');
  let sheetAnchor = null, pinned = false, hoverT = null;
  function openSheet(anchor, label, bodyHTML, { focus = true } = {}) {
    if (sheetAnchor && sheetAnchor !== anchor) sheetAnchor.setAttribute('aria-expanded', 'false');
    sheetAnchor = anchor;
    anchor?.setAttribute('aria-expanded', 'true');
    $('.sheet-label', sheet).textContent = label;
    $('.sheet-body', sheet).innerHTML = bodyHTML;
    sheet.hidden = false;
    sheet.classList.remove('pop'); void sheet.offsetWidth; sheet.classList.add('pop');
    position(anchor);
    if (focus) $('.sheet-close', sheet).focus({ preventScroll: true });
  }
  function position(anchor) {
    if (!anchor || innerWidth <= 600) { sheet.style.left = sheet.style.top = ''; return; }
    const r = anchor.getBoundingClientRect();
    const w = sheet.offsetWidth, h = sheet.offsetHeight;
    let x = Math.min(Math.max(12, r.left + r.width / 2 - w * 0.3), innerWidth - w - 12);
    let y = r.bottom + 14;
    if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 14);
    sheet.style.left = `${x}px`;
    sheet.style.top = `${y}px`;
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    pinned = false;
    const a = sheetAnchor;
    sheetAnchor = null;
    if (a) { a.setAttribute('aria-expanded', 'false'); if (sheet.contains(document.activeElement) || document.activeElement === document.body) a.focus({ preventScroll: true }); }
  }
  $('.sheet-close', sheet).addEventListener('click', closeSheet);
  document.addEventListener('pointerdown', (e) => {
    if (sheet.hidden || sheet.contains(e.target) || e.target.closest('a.note-ref, .gloss, .riq-btn')) return;
    closeSheet();
  });
  addEventListener('resize', () => { if (!sheet.hidden) position(sheetAnchor); });

  const pageLink = (n, txt) => (meta.some((m) => m.page === n) ? `<a href="#p-${n}" data-goto-ui="${n}">${txt}</a>` : txt);
  sheet.addEventListener('click', (e) => {
    const a = e.target.closest('[data-goto-ui]');
    if (!a) return;
    e.preventDefault();
    closeSheet();
    goHash(`#p-${a.dataset.gotoUi}`, true);
  });

  function openNote(a) {
    const n = a.dataset.note;
    openSheet(a, `Nota ${n}`, `<p>${data.notes[n]}</p><div class="sheet-more">→ ${pageLink(132, 'Note, p. 132')}</div>`);
  }
  function openGloss(el, opts) {
    const g = data.glossary.find((x) => x.id === el.dataset.gloss);
    if (!g) return;
    const term = document.createElement('div'); term.textContent = g.term;
    openSheet(el, 'Glossario', `<p class="term">${term.innerHTML}</p><p>${g.def}</p><div class="sheet-more">→ ${pageLink(g.page, `Glossario, p. ${g.page}`)}</div>`, opts);
  }
  // anteprima al passaggio del mouse
  bookEl.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const g = e.target.closest('.gloss');
    if (!g || pinned) return;
    clearTimeout(hoverT);
    hoverT = setTimeout(() => openGloss(g, { focus: false }), 260);
  });
  bookEl.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse' || !e.target.closest('.gloss')) return;
    clearTimeout(hoverT);
    if (!pinned) hoverT = setTimeout(() => { if (!sheet.matches(':hover') && !pinned) closeSheet(); }, 350);
  });
  sheet.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !pinned && sheetAnchor?.classList.contains('gloss')) closeSheet(); });

  // ───────── riquadro dell'Apertura: lo spazio di mezzo del lettore ─────────
  // nel libro il bottone sta nel margine sinistro, sotto l'ultima nota a margine e sopra il piede
  const riqPlacers = [];
  function placeRiq(box, btn) {
    btn.style.top = '0px';
    if (book.mode === 'flow') return;
    const sec = box.closest('section.page');
    const s = parseFloat(getComputedStyle(html).getPropertyValue('--s')) || 1;
    const top = btn.getBoundingClientRect().top;
    let low = top;
    sec.querySelectorAll('.side').forEach((sd) => { low = Math.max(low, sd.getBoundingClientRect().bottom + 10 * s); });
    let shift = (low - top) / s;
    const folio = sec.querySelector('.folio');
    if (folio) {
      const room = (folio.getBoundingClientRect().top - top) / s - btn.offsetHeight - 8;
      shift = Math.min(shift, Math.max(0, room));
    }
    btn.style.top = `${Math.round(shift)}px`;
  }
  document.querySelectorAll('[data-riquadro="spazio-di-mezzo"]').forEach((box) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'riq-btn';
    btn.dataset.ui = '';
    box.appendChild(btn);
    const label = () => {
      const v = store.get(LS_SPAZIO);
      btn.innerHTML = '<span class="riq-k">✎ Il vostro spazio di mezzo</span><span class="riq-v"></span>';
      const val = btn.querySelector('.riq-v');
      val.textContent = v ? `«${v.length > 60 ? `${v.slice(0, 58)}…` : v}»` : 'Scrivetelo qui';
      val.classList.toggle('empty', !v);
      requestAnimationFrame(() => placeRiq(box, btn));
      btn.setAttribute('aria-label', v ? `Il vostro spazio di mezzo: ${v}. Modifica` : 'Scrivete il vostro spazio di mezzo');
    };
    label();
    onSpazio(label);
    riqPlacers.push(() => placeRiq(box, btn));
    btn.addEventListener('click', () => {
      openSheet(btn, '● Il vostro spazio di mezzo', `
        <label class="sr-only" for="spazio-input">Il vostro spazio di mezzo</label>
        <textarea id="spazio-input" maxlength="400" placeholder="Un angolo di città che attraversate ogni giorno…"></textarea>
        <div class="row"><button type="button" class="btn" data-act="save">Salva</button><button type="button" class="btn ghost" data-act="clear">Cancella</button><span class="saved" aria-live="polite"></span></div>`, { focus: false });
      const ta = $('#spazio-input');
      ta.value = store.get(LS_SPAZIO) || '';
      ta.focus();
      sheet.querySelector('[data-act="save"]').onclick = () => {
        const v = ta.value.trim();
        setSpazio(v || null);
        sheet.querySelector('.saved').textContent = v ? 'Salvato su questo dispositivo' : '';
        if (v) setTimeout(closeSheet, 1100);
      };
      sheet.querySelector('[data-act="clear"]').onclick = () => { ta.value = ''; setSpazio(null); ta.focus(); };
    });
  });

  // ───────── Epilogo, «ultima cosa»: si riprende lo spazio di mezzo dell'Apertura ─────────
  document.querySelectorAll('[data-riquadro="ultima-cosa"]').forEach((box) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'riq-btn';
    btn.dataset.ui = '';
    box.appendChild(btn);
    const label = () => {
      const v = getSpazio();
      btn.innerHTML = '<span class="riq-k">✎ Il vostro spazio di mezzo</span><span class="riq-v"></span>';
      const val = btn.querySelector('.riq-v');
      val.textContent = v ? `«${short(v, 60)}»` : 'Non l’avete ancora scritto';
      val.classList.toggle('empty', !v);
      btn.setAttribute('aria-label', v ? `Il vostro spazio di mezzo: ${v}. Cosa ci mettete, e con chi` : 'Cosa ci mettete, e con chi');
      requestAnimationFrame(() => placeRiq(box, btn));
    };
    label();
    onSpazio(label);
    riqPlacers.push(() => placeRiq(box, btn));
    btn.addEventListener('click', () => {
      const v = getSpazio();
      const esc = (t) => { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
      openSheet(btn, '● Ultima cosa', `
        <p class="term">${v ? `«${esc(v)}»` : `Non l’avete ancora scritto: ${pageLink(5, 'tornate a p. 5')}.`}</p>
        <label class="sheet-k" for="cosa-input">Cosa ci mettete?</label>
        <textarea id="cosa-input" maxlength="600"></textarea>
        <label class="sheet-k" for="chi-input">E con chi lo fate?</label>
        <textarea id="chi-input" maxlength="600"></textarea>
        <div class="row"><span class="saved" aria-live="polite">Si salva da sé, solo su questo dispositivo.</span></div>`, { focus: false });
      [['#cosa-input', 'us:appunti-cosa'], ['#chi-input', 'us:appunti-con-chi']].forEach(([sel, key]) => {
        const ta = $(sel);
        ta.value = store.get(key) || '';
        ta.addEventListener('input', () => {
          store.set(key, ta.value);
          document.querySelectorAll(`[data-write="${key.replace('us:appunti-', '')}"] textarea`).forEach((t) => { t.value = ta.value; });
        });
      });
      $('#cosa-input').focus();
    });
  });

  // ───────── lightbox ─────────
  const lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('.lb-cap', lb);
  let lbFrom = null;
  function openLightbox(img) {
    lbFrom = img;
    lbImg.src = img.dataset.zoom;
    lbImg.alt = img.alt || '';
    lbCap.textContent = captionOf(img);
    lb.hidden = false;
    $('.lb-close', lb).focus();
  }
  // la didascalia ▣ della stessa pagina (o della pagina sinistra, per le doppie)
  function captionOf(img) {
    const clean = (t) => t.replace(/\s+/g, ' ').replace(/^▣\s*/, '').trim();
    const fig = img.closest('figure')?.querySelector('figcaption');
    if (fig) return clean(fig.textContent);
    const caps = (sec) => [...sec.querySelectorAll('p, div')].filter((n) => /^\s*▣/.test(n.textContent) && !n.querySelector('p, div'));
    const sec = img.closest('section.page');
    // risale dal genitore dell'immagine finché trova una didascalia vicina
    for (let el = img.parentElement; el && el !== sec; el = el.parentElement) {
      const c = caps(el);
      if (c.length === 1) return clean(c[0].textContent);
      if (c.length > 1) break;
    }
    let all = caps(sec);
    if (!all.length && sec.closest('.panel')?.classList.contains('k-spread-r')) {
      const prev = sec.closest('.panel').previousElementSibling?.querySelector('section.page');
      if (prev) all = caps(prev);
    }
    if (all.length === 1 && sec.querySelectorAll('img[data-zoom]').length <= 1) return clean(all[0].textContent);
    return img.alt || '';
  }
  function closeLightbox() { if (lb.hidden) return; lb.hidden = true; lbImg.removeAttribute('src'); lbFrom?.focus?.(); }
  lb.addEventListener('click', closeLightbox);

  // ───────── parallasse leggero sulle foto al vivo ─────────
  if (html.classList.contains('anim')) {
    let raf = 0, mx = 0, my = 0;
    addEventListener('pointermove', (e) => {
      if (book.mode === 'flow' || e.pointerType !== 'mouse') return;
      mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        book.view.forEach((k) => book.panels[k].querySelectorAll('img[data-parallax]').forEach((im) => {
          im.style.setProperty('--px', `${(-mx * 9).toFixed(2)}px`);
          im.style.setProperty('--py', `${(-my * 7).toFixed(2)}px`);
        }));
      });
    }, { passive: true });
  }

  // ───────── avvisi ─────────
  let toastEl = null, toastT;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'sheet';
      toastEl.setAttribute('role', 'status');
      toastEl.style.cssText = 'left:50%;bottom:24px;top:auto;translate:-50% 0;rotate:0.4deg;font:400 15px/1.3 "Bodoni Moda",serif;z-index:75';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => (toastEl.hidden = true), 3200);
  }

  wake(3200);
  return { onChange, kFromHash, openSheet, closeSheet, toast };
}
