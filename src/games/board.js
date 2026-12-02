// Il gioco della jam: tabellone di 30 caselle, dado, 2–4 segnalini.
// Regole dal libro (pp. 118–119): rosse = indietro di tre; tonde (check­point) = fermi un turno;
// gialle = oracolo; chi arriva alla 30 aspetta gli altri; a fine partita il tabellone torna vuoto.
import { store, getSpazio, onSpazio, short, isFlow } from '../store.js';

const KEY = 'us:tabellone';
// i quattro segnalini di p. 119
const PIECES = [
  { name: 'Il jammer', color: '#CC2220', radius: '50%' },
  { name: 'L’oracolo', color: '#FFDD00', radius: '0' },
  { name: 'Il mentore', color: '#00A7E1', radius: '50% 50% 50% 0' },
  { name: 'Il barbaro gentile', color: '#FF6D2D', radius: '0 50%' },
];
const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function initBoard(grid, { announce, motion }) {
  const cells = [...grid.querySelectorAll('[data-cell]')].sort((a, b) => +a.dataset.cell - +b.dataset.cell);
  const kindOf = (n) => cells[n - 1]?.dataset.kind;
  const nameOf = (n) => cells[n - 1]?.children[1]?.textContent.replace(/­/g, '') || '';
  grid.style.position = 'relative';

  // lo spazio di mezzo del lettore sulla casella 1
  const c1 = cells[0];
  const note = document.createElement('span');
  note.className = 'cell-note';
  note.dataset.ui = '';
  c1.appendChild(note);
  const showSpazio = () => { const v = getSpazio(); note.textContent = v ? `«${short(v, 42)}»` : ''; note.hidden = !v; };
  showSpazio();
  onSpazio(showSpazio);

  // segnalini
  const layer = document.createElement('div');
  layer.className = 'tokens';
  layer.dataset.ui = '';
  layer.setAttribute('aria-hidden', 'true');
  grid.appendChild(layer);
  const tokens = PIECES.map((p) => {
    const t = document.createElement('div');
    t.className = 'token';
    t.style.background = p.color;
    t.style.borderRadius = p.radius;
    layer.appendChild(t);
    return t;
  });

  // il cruscotto (nello spazio vuoto della pagina sotto il tabellone)
  // (nella vista pagina la pagina è piena: il cruscotto sta nel margine esterno, come i riquadri)
  const section = grid.closest('section');
  const dockHost = section.querySelector('[data-board-dock]') || grid;
  const dock = document.createElement('div');
  dock.className = 'board-dock';
  dock.dataset.ui = '';
  dock.innerHTML = `
    <div class="bd-players" role="group" aria-label="Numero di giocatori">
      <span class="bd-k">Giocatori</span>
      ${[2, 3, 4].map((n) => `<button type="button" data-n="${n}" aria-pressed="false">${n}</button>`).join('')}
    </div>
    <div class="bd-turn"><span class="bd-piece" aria-hidden="true"></span><span class="bd-name"></span></div>
    <button type="button" class="bd-die" aria-label="Tira il dado"><span aria-hidden="true">⚄</span></button>
    <div class="bd-status" aria-live="polite"></div>
    <button type="button" class="bd-reset">↺ Tabellone vuoto</button>
    <button type="button" class="bd-min" aria-expanded="true" aria-label="Riduci il cruscotto">–</button>`;
  // vista testo: sotto il tabellone. Vista pagina (la pagina è piena): un cartoncino fuori pagina,
  // nel margine esterno se c'è posto, altrimenti nell'angolo in basso, riducibile al solo dado.
  let touched = false;
  function setMini(mini) {
    dock.classList.toggle('mini', mini);
    $('.bd-min').textContent = mini ? '+' : '–';
    $('.bd-min').setAttribute('aria-expanded', String(!mini));
    $('.bd-min').setAttribute('aria-label', mini ? 'Apri il cruscotto' : 'Riduci il cruscotto');
  }
  function seat() {
    const flow = isFlow();
    const host = flow ? dockHost : document.body;
    if (dock.parentNode !== host) host.appendChild(dock);
    dock.classList.toggle('float-dock', !flow);
    if (flow) { dock.style.left = dock.style.top = dock.style.bottom = ''; dock.classList.remove('in-margin'); return; }
    const r = section.getBoundingClientRect();
    const room = r.left - 16;
    const W = 150;
    if (r.width && room >= W) {
      dock.classList.add('in-margin');
      dock.style.left = `${Math.max(8, r.left - W - 14)}px`;
      dock.style.top = `${grid.getBoundingClientRect().top}px`;
      dock.style.bottom = '';
    } else {
      dock.classList.remove('in-margin');
      if (!touched) setMini(true); // nell'angolo parte ridotto, per non coprire il testo
      dock.style.left = '12px';
      dock.style.top = '';
      dock.style.bottom = '14px';
    }
  }
  const $ = (s) => dock.querySelector(s);
  seat();

  const fresh = (n) => ({ n, pos: Array(n).fill(1), skip: Array(n).fill(false), turn: 0, msg: '' });
  let st = store.json(KEY, null);
  if (!st || !Array.isArray(st.pos)) st = fresh(2);
  let rolling = false;
  const save = () => store.setJson(KEY, st);

  function place() {
    const per = {};
    st.pos.forEach((p, i) => {
      const cell = cells[p - 1];
      const slot = (per[p] = (per[p] || 0) + 1) - 1;
      const w = cell.offsetWidth, h = cell.offsetHeight;
      const dx = [0.27, 0.73, 0.27, 0.73][slot] * w, dy = [0.74, 0.74, 0.26, 0.26][slot] * h;
      tokens[i].style.translate = `${cell.offsetLeft + dx}px ${cell.offsetTop + dy}px`;
      tokens[i].hidden = false;
      tokens[i].classList.toggle('active', i === st.turn && !done());
    });
    tokens.forEach((t, i) => { if (i >= st.n) t.hidden = true; });
  }
  const done = () => st.pos.every((p) => p >= 30);

  function render() {
    seat();
    dock.querySelectorAll('.bd-players button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.n === st.n)));
    const P = PIECES[st.turn];
    $('.bd-piece').style.background = P.color;
    $('.bd-piece').style.borderRadius = P.radius;
    $('.bd-name').textContent = done() ? 'Tutti alla 30' : P.name;
    $('.bd-status').textContent = st.msg || '';
    $('.bd-die').disabled = done() || rolling;
    $('.bd-die').setAttribute('aria-label', done() ? 'Partita finita' : `Tira il dado: tocca a ${P.name}`);
    place();
  }

  function nextTurn() {
    if (done()) { st.msg = 'Partita finita. Rimettete tutto a posto.'; return; }
    for (let k = 1; k <= st.n; k++) {
      const i = (st.turn + k) % st.n;
      if (st.pos[i] >= 30) continue;
      if (st.skip[i]) { st.skip[i] = false; st.msg += ` ${PIECES[i].name} resta fermo un turno.`; continue; }
      st.turn = i;
      return;
    }
  }

  async function roll() {
    if (rolling || done()) return;
    rolling = true;
    render();
    const die = $('.bd-die span');
    const r = 1 + Math.floor(Math.random() * 6);
    if (motion()) {
      $('.bd-die').classList.add('rolling');
      for (let k = 0; k < 9; k++) { die.textContent = FACES[(r + k * 5) % 6]; await wait(55 + k * 9); }
      $('.bd-die').classList.remove('rolling');
    }
    die.textContent = FACES[r - 1];
    const i = st.turn, P = PIECES[i];
    const target = Math.min(30, st.pos[i] + r);
    while (st.pos[i] < target) { st.pos[i]++; place(); if (motion()) await wait(170); }
    const n = st.pos[i];
    let msg = `${P.name}: ${r} → ${n} · ${nameOf(n)}`;
    if (n >= 30) msg += '. Aspetta gli altri.';
    else if (kindOf(n) === 'imprevisto') {
      msg += ' · indietro di tre';
      if (motion()) await wait(450);
      for (let k = 0; k < 3 && st.pos[i] > 1; k++) { st.pos[i]--; place(); if (motion()) await wait(150); }
      msg += ` → ${st.pos[i]}`;
    } else if (kindOf(n) === 'checkpoint') { st.skip[i] = true; msg += ' · fermo un turno'; }
    st.msg = msg;
    announce?.(msg);
    nextTurn();
    rolling = false;
    save();
    render();
  }

  $('.bd-die').addEventListener('click', roll);
  $('.bd-min').addEventListener('click', () => { touched = true; setMini(!dock.classList.contains('mini')); });
  dock.querySelectorAll('.bd-players button').forEach((b) => b.addEventListener('click', () => {
    if (+b.dataset.n === st.n) return;
    st = fresh(+b.dataset.n); save(); render();
  }));
  $('.bd-reset').addEventListener('click', () => { st = fresh(st.n); save(); render(); announce?.('Tabellone vuoto.'); });
  ['pointerdown', 'wheel', 'touchstart'].forEach((ev) => dock.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));

  grid.closest('.panel')?.addEventListener('pagein', () => { requestAnimationFrame(render); setTimeout(seat, 1000); });
  addEventListener('resize', () => requestAnimationFrame(render));
  render();
}
