// «Unite i puntini» — da 1 a 24 e ritorno all'1, col dito, il mouse, la penna o la tastiera.
const NS = 'http://www.w3.org/2000/svg';
const KEY = 'us:puntini';

export function initDots(panel, { announce } = {}) {
  const dots = [...panel.querySelectorAll('.dot')]
    .map((el) => ({ n: +el.dataset.n, x: +el.dataset.x, y: +el.dataset.y, el }))
    .sort((a, b) => a.n - b.n);
  const N = dots.length;
  if (!N) return;

  // inchiostro sopra la sagoma guida, sotto i numeri
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'dots-ink');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(NS, 'polyline');
  path.setAttribute('class', 'ink-path');
  path.setAttribute('vector-effect', 'non-scaling-stroke');
  const rubber = document.createElementNS(NS, 'line');
  rubber.setAttribute('class', 'ink-rubber');
  rubber.setAttribute('vector-effect', 'non-scaling-stroke');
  rubber.style.display = 'none';
  svg.append(path, rubber);
  panel.querySelector('svg').after(svg);

  // un bersaglio accessibile per ogni punto
  const hits = dots.map((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot-hit';
    b.dataset.ui = '';
    b.style.left = `${d.x}%`;
    b.style.top = `${d.y}%`;
    b.setAttribute('aria-label', `Punto ${d.n}`);
    panel.appendChild(b);
    return b;
  });
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'dots-reset';
  reset.dataset.ui = '';
  reset.textContent = '↺ Ricomincia';
  panel.appendChild(reset);
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Unite i puntini: tracciato da 1 a 24 e ritorno a 1');

  let seq = [];
  let done = false;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.seq)) { seq = saved.seq.filter((i) => i >= 0 && i < N); done = !!saved.done && seq.length === N; }
  } catch (e) { /* ignora */ }

  const expected = () => (done ? -1 : seq.length === N ? 0 : seq.length);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ seq, done })); } catch (e) { /* ignora */ } };

  function render() {
    const pts = seq.map((i) => `${dots[i].x},${dots[i].y}`);
    if (done) pts.push(`${dots[0].x},${dots[0].y}`);
    path.setAttribute('points', pts.join(' '));
    const ex = expected();
    hits.forEach((h, i) => {
      h.classList.toggle('done', seq.includes(i));
      h.classList.toggle('next', i === ex);
      h.tabIndex = i === ex ? 0 : -1;
      h.setAttribute('aria-label', `Punto ${dots[i].n}${i === ex ? (seq.length === N ? ' — chiudete il disegno' : ' — il prossimo') : seq.includes(i) ? ' — già unito' : ''}`);
    });
    panel.classList.toggle('started', seq.length > 0);
    panel.classList.toggle('complete', done);
  }

  function connect(i) {
    const ex = expected();
    if (i !== ex) return false;
    if (seq.length === N && i === 0) {
      done = true;
      announce?.('Disegno completato.');
    } else seq.push(i);
    render();
    save();
    if (!done) { hits[expected()]?.focus?.({ preventScroll: true }); }
    return true;
  }

  function hint() {
    const h = hits[expected()];
    if (!h) return;
    h.classList.remove('hint'); void h.offsetWidth; h.classList.add('hint');
  }

  // disegno col puntatore
  let drawing = null;
  const local = (e) => {
    const r = panel.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, r };
  };
  function startDraw(e, from) {
    drawing = { id: e.pointerId, from, target: e.currentTarget };
    e.currentTarget.setPointerCapture(e.pointerId);
    rubber.setAttribute('x1', dots[from].x); rubber.setAttribute('y1', dots[from].y);
    rubber.setAttribute('x2', dots[from].x); rubber.setAttribute('y2', dots[from].y);
    rubber.style.display = '';
  }
  function moveDraw(e) {
    if (!drawing || e.pointerId !== drawing.id) return;
    const p = local(e);
    rubber.setAttribute('x2', p.x.toFixed(2)); rubber.setAttribute('y2', p.y.toFixed(2));
    const ex = expected();
    if (ex < 0) return;
    const d = dots[ex];
    const dx = ((p.x - d.x) / 100) * p.r.width, dy = ((p.y - d.y) / 100) * p.r.height;
    const radius = Math.max(14, p.r.width * 0.035);
    if (dx * dx + dy * dy < radius * radius) {
      connect(ex);
      if (done) endDraw();
      else { drawing.from = ex; rubber.setAttribute('x1', d.x); rubber.setAttribute('y1', d.y); }
    }
  }
  function endDraw() { drawing = null; rubber.style.display = 'none'; }

  hits.forEach((h, i) => {
    h.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (done) return;
      const last = seq[seq.length - 1];
      if (seq.length === 0 && i === 0) { connect(0); startDraw(e, 0); }
      else if (i === last) startDraw(e, i);
      else if (i === expected()) { connect(i); if (!done) startDraw(e, i); }
      else hint();
    });
    h.addEventListener('pointermove', moveDraw);
    h.addEventListener('pointerup', endDraw);
    h.addEventListener('pointercancel', endDraw);
    // tastiera (Invio / Spazio): il clic generato dal puntatore ha detail > 0 e viene ignorato
    h.addEventListener('click', (e) => { if (e.detail === 0 && !connect(i)) hint(); });
  });
  reset.addEventListener('click', () => {
    seq = []; done = false; save(); render();
    hits[0].focus({ preventScroll: true });
    announce?.('Disegno cancellato.');
  });

  render();
}
