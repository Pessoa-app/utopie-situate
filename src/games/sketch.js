// Fogli da disegnare (pp. 47, 82, 121) e «Muovete il dito» (p. 120).
import { store, isFlow, getSpazio, onSpazio, short } from '../store.js';

const html = document.documentElement;

export function initSketch(box, { announce }) {
  const id = box.dataset.sketch;
  const KEY = `us:disegno-${id}`;
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  box.classList.add('sketch-box');

  const canvas = document.createElement('canvas');
  canvas.className = 'sketch-canvas';
  canvas.dataset.ui = '';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Foglio da disegnare');
  box.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const stamps = [...(box.dataset.stamps || '')];
  const bar = document.createElement('div');
  bar.className = 'sketch-bar';
  bar.dataset.ui = '';
  bar.innerHTML = `
    <button type="button" class="sk-start">✎ Disegnate qui</button>
    <span class="sk-tools" role="group" aria-label="Strumenti">
      <button type="button" data-tool="pen" aria-pressed="true" aria-label="Matita">✎</button>
      ${stamps.map((s) => `<button type="button" data-tool="${s}" aria-pressed="false" aria-label="Segno ${s === '✕' ? 'croce' : 'cerchio'}">${s}</button>`).join('')}
      <button type="button" data-tool="eraser" aria-pressed="false" aria-label="Gomma">⌫</button>
      <button type="button" data-act="clear" aria-label="Cancella tutto">↺</button>
      <button type="button" data-act="save" aria-label="Salva come immagine">↓</button>
      <button type="button" data-act="done" class="sk-done">Fine</button>
    </span>`;
  box.appendChild(bar);

  if (id === '121') {
    const note = document.createElement('div');
    note.className = 'sketch-note';
    note.dataset.ui = '';
    box.appendChild(note);
    const show = () => { const v = getSpazio(); note.textContent = v ? `Il vostro spazio di mezzo: «${short(v, 60)}»` : ''; note.hidden = !v; };
    show();
    onSpazio(show);
  }

  let tool = 'pen', drawing = false, last = null, saved = store.get(KEY);
  const W = () => box.clientWidth, H = () => box.clientHeight;
  function size() {
    const w = W(), h = H();
    if (!w || !h) return;
    const dpr = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
    if (canvas.width === Math.round(w * dpr) && canvas.height === Math.round(h * dpr)) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    restore();
  }
  function restore() {
    if (!saved) return;
    const img = new Image();
    img.onload = () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(img, 0, 0, canvas.width, canvas.height); ctx.restore(); };
    img.src = saved;
  }
  let saveT;
  const persist = () => { clearTimeout(saveT); saveT = setTimeout(() => { saved = canvas.toDataURL('image/png'); store.set(KEY, saved); }, 300); };

  const active = () => !isFlow() || box.classList.contains('drawing');
  const pt = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W(), y: ((e.clientY - r.top) / r.height) * H(), p: e.pressure || 0.5 };
  };
  function stamp(p, s) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    const r = 9;
    ctx.beginPath();
    if (s === '✕') { ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r); ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r); }
    else ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!active()) return;
    e.preventDefault();
    e.stopPropagation();
    size();
    const p = pt(e);
    if (stamps.includes(tool)) { stamp(p, tool); persist(); return; }
    drawing = true;
    last = p;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;
    const p = pt(e);
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = '#000';
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = tool === 'eraser' ? 18 : 1.2 + p.p * 1.6;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last = p;
  });
  const end = () => { if (drawing) { drawing = false; persist(); } };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('wheel', (e) => { if (active()) e.stopPropagation(); }, { passive: true });

  bar.addEventListener('pointerdown', (e) => e.stopPropagation());
  bar.querySelector('.sk-start').addEventListener('click', () => { box.classList.add('drawing'); size(); announce?.('Foglio pronto: disegnate col dito.'); });
  bar.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => {
    tool = b.dataset.tool;
    bar.querySelectorAll('[data-tool]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  bar.querySelector('[data-act="clear"]').addEventListener('click', () => {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore();
    saved = null; store.set(KEY, null); announce?.('Foglio cancellato.');
  });
  bar.querySelector('[data-act="save"]').addEventListener('click', () => {
    // esporta su fondo bianco
    const out = document.createElement('canvas');
    out.width = canvas.width; out.height = canvas.height;
    const o = out.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height); o.drawImage(canvas, 0, 0);
    const a = document.createElement('a');
    a.download = `utopie-situate-p${id}.png`;
    a.href = out.toDataURL('image/png');
    a.click();
  });
  bar.querySelector('[data-act="done"]').addEventListener('click', () => box.classList.remove('drawing'));

  box.closest('.panel')?.addEventListener('pagein', () => requestAnimationFrame(size));
  new ResizeObserver(() => size()).observe(box);
  void html;
}

// «Uscite dal centro seguendo un cerchio alla volta, senza staccare il dito.»
export function initRings(area, { announce }) {
  const disk = [...area.children].find((c) => /border-radius:\s*50%/.test(c.getAttribute('style') || '') && /repeating-radial-gradient/.test(c.getAttribute('style') || ''));
  const center = [...area.children].find((c) => c !== disk && /border-radius:\s*50%/.test(c.getAttribute('style') || ''));
  if (!disk || !center) return;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'rings-trace');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'path');
  svg.appendChild(path);
  area.appendChild(svg);
  const counter = document.createElement('div');
  counter.className = 'rings-count';
  counter.dataset.ui = '';
  counter.setAttribute('aria-live', 'polite');
  area.appendChild(counter);
  center.classList.add('rings-start');
  center.tabIndex = -1;

  const RING = 11; // passo degli anelli nel libro (px di pagina)
  let pts = [], max = 0, active = false;
  const local = (e) => {
    const r = area.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * area.clientWidth, y: ((e.clientY - r.top) / r.height) * area.clientHeight };
  };
  const mid = () => ({ x: disk.offsetLeft + disk.offsetWidth / 2, y: disk.offsetTop + disk.offsetHeight / 2 });
  const sync = () => { svg.setAttribute('viewBox', `0 0 ${area.clientWidth} ${area.clientHeight}`); };

  function begin(e) {
    const p = local(e), c = mid();
    if (Math.hypot(p.x - c.x, p.y - c.y) > center.offsetWidth * 0.9) return;
    e.preventDefault();
    e.stopPropagation();
    sync();
    active = true;
    pts = [p];
    max = 0;
    area.setPointerCapture(e.pointerId);
    area.classList.add('tracing');
    counter.textContent = '0';
  }
  area.addEventListener('pointerdown', begin);
  area.addEventListener('pointermove', (e) => {
    if (!active) return;
    const p = local(e), c = mid();
    pts.push(p);
    const scale = disk.offsetWidth / 446; // il disco è 118 mm
    max = Math.max(max, Math.hypot(p.x - c.x, p.y - c.y));
    const n = Math.min(Math.floor(disk.offsetWidth / 2 / (RING * scale)), Math.floor(max / (RING * scale)));
    counter.textContent = String(n);
    path.setAttribute('d', `M${pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join('L')}`);
  });
  const end = () => {
    if (!active) return;
    active = false;
    area.classList.remove('tracing');
    announce?.(`Anelli attraversati: ${counter.textContent}`);
  };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);
}
