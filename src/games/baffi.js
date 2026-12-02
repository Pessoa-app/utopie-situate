// «Mettete i baffi su dieci cose» (p. 31), «Disegnate, poi baffate» (p. 32), «Dieci baffi da ritagliare» (p. 33).
// Si sceglie un baffo toccando una casella, oppure lo si trascina dalla p. 33 quando è aperta accanto.
// I baffi incollati si spostano trascinandoli; un doppio clic (o «togli») li stacca.
import { store, pageScale } from '../store.js';

const KEY = 'us:baffi';

export function initBaffi({ openSheet, closeSheet, announce }) {
  const source = document.querySelector('[data-game="baffi-source"]');
  if (!source) return;
  const baffi = [...source.querySelectorAll('svg[data-baffo]')].map((svg) => ({
    id: svg.dataset.baffo,
    svg: svg.outerHTML.replace(/ data-baffo="\d+"/, '').replace(/style="[^"]*"/, ''),
    name: svg.parentNode.textContent.replace('✂', '').trim(),
  }));
  let placed = store.json(KEY, []); // { cell: '31-4', id: '3', x: 0.5, y: 0.5 }
  const save = () => store.setJson(KEY, placed);
  const cells = new Map();
  document.querySelectorAll('[data-baffo-cell]').forEach((c) => { c.style.position = 'relative'; cells.set(c.dataset.baffoCell, c); });

  function render() {
    document.querySelectorAll('.baffo-sticker, .baffo-num').forEach((n) => n.remove());
    placed.forEach((b, i) => {
      const cell = cells.get(b.cell);
      const def = baffi.find((x) => x.id === b.id);
      if (!cell || !def) return;
      const el = document.createElement('div');
      el.className = 'baffo-sticker';
      el.dataset.ui = '';
      el.tabIndex = 0;
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', `Baffo ${def.name}`);
      el.innerHTML = def.svg;
      el.style.left = `${b.x * 100}%`;
      el.style.top = `${b.y * 100}%`;
      el.style.rotate = `${b.r || 0}deg`;
      cell.appendChild(el);
      drag(el, i);
      // p. 32: il numero del baffo scritto a mano sulla riga «baffo nº ____»
      if (b.cell.startsWith('32-')) {
        const num = document.createElement('span');
        num.className = 'baffo-num';
        num.dataset.ui = '';
        num.setAttribute('aria-hidden', 'true');
        num.textContent = b.id;
        cell.appendChild(num);
      }
    });
  }

  function drag(el, i) {
    let start = null;
    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      start = { x: e.clientX, y: e.clientY, b: { ...placed[i] }, moved: false };
      el.classList.add('lift');
    });
    el.addEventListener('pointermove', (e) => {
      if (!start) return;
      const r = el.parentNode.getBoundingClientRect();
      const dx = (e.clientX - start.x) / r.width, dy = (e.clientY - start.y) / r.height;
      if (Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) > 4) start.moved = true;
      placed[i].x = Math.min(1, Math.max(0, start.b.x + dx));
      placed[i].y = Math.min(1, Math.max(0, start.b.y + dy));
      el.style.left = `${placed[i].x * 100}%`;
      el.style.top = `${placed[i].y * 100}%`;
    });
    const end = () => { if (!start) return; el.classList.remove('lift'); if (start.moved) save(); start = null; };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('dblclick', () => remove(i));
    el.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') remove(i); });
  }
  function remove(i) { placed.splice(i, 1); save(); render(); announce?.('Baffo staccato.'); }

  function add(cell, id, x = 0.5, y = 0.55) {
    placed = placed.filter((b) => !(b.cell === cell && cell.startsWith('32-'))); // a p. 32 un baffo per casella
    placed.push({ cell, id, x, y, r: Math.round(Math.random() * 14 - 7) });
    save();
    render();
  }

  // scelta del baffo da una tavolozza (tocco sulla casella)
  function palette(cell) {
    const key = cell.dataset.baffoCell;
    openSheet(cell, 'Scegliete il baffo', `<div class="baffi-pal">${baffi.map((b) => `<button type="button" data-id="${b.id}" aria-label="Baffo ${b.name}">${b.svg}<span>${b.name}</span></button>`).join('')}</div>
      ${placed.some((b) => b.cell === key) ? '<div class="row"><button type="button" class="btn ghost" data-clear>Togli i baffi da questa casella</button></div>' : ''}`, { focus: false });
    const sheet = document.getElementById('sheet');
    sheet.querySelectorAll('.baffi-pal button').forEach((btn) => btn.addEventListener('click', () => {
      add(key, btn.dataset.id);
      closeSheet();
      announce?.('Baffo incollato.');
    }));
    sheet.querySelector('[data-clear]')?.addEventListener('click', () => { placed = placed.filter((b) => b.cell !== key); save(); render(); closeSheet(); });
    sheet.querySelector('.baffi-pal button')?.focus();
  }
  cells.forEach((cell) => {
    cell.classList.add('baffo-target');
    cell.tabIndex = 0;
    cell.setAttribute('role', 'button');
    cell.setAttribute('aria-label', `${cell.textContent.replace(/\s+/g, ' ').trim()} — mettete un baffo`);
    cell.addEventListener('click', (e) => {
      if (e.target.closest('.baffo-sticker, input')) return;
      palette(cell);
    });
    cell.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === cell) { e.preventDefault(); palette(cell); } });
  });

  // trascinare un baffo dalla p. 33 a una casella visibile (doppia pagina 32–33)
  source.querySelectorAll('svg[data-baffo]').forEach((svg) => {
    const holder = svg.parentNode;
    holder.classList.add('baffo-source');
    svg.style.touchAction = 'none';
    svg.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const ghost = document.createElement('div');
      ghost.className = 'baffo-ghost';
      ghost.innerHTML = svg.outerHTML;
      const w = svg.getBoundingClientRect().width;
      ghost.style.width = `${w}px`;
      document.body.appendChild(ghost);
      const move = (ev) => { ghost.style.translate = `${ev.clientX - w / 2}px ${ev.clientY - w * 0.2}px`; };
      move(e);
      svg.setPointerCapture(e.pointerId);
      const up = (ev) => {
        svg.removeEventListener('pointermove', move);
        svg.removeEventListener('pointerup', up);
        svg.removeEventListener('pointercancel', up);
        ghost.style.display = 'none';
        const under = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-baffo-cell]');
        ghost.remove();
        if (!under) return;
        const r = under.getBoundingClientRect();
        add(under.dataset.baffoCell, svg.dataset.baffo, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
        announce?.('Baffo incollato.');
      };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
    });
  });
  void pageScale;
  render();
}
