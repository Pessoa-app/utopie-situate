import './styles/book.css';
import './styles/ui.css';
import './styles/games.css';
import { createBook } from './book.js';
import { initUI } from './ui.js';
import { initCoverCursor } from './cursor.js';
import { initEffects } from './effects.js';
import { initDots } from './games/dots.js';
import { initBoard } from './games/board.js';
import { initBaffi } from './games/baffi.js';
import { initSketch, initRings } from './games/sketch.js';
import { initLines, initNotes } from './games/write.js';

let ui = null, cover = null;
const book = createBook({ onChange: (s) => { ui?.onChange(s); cover?.update(s); } });
ui = initUI(book);
cover = initCoverCursor(book);

const live = document.getElementById('live');
const announce = (t) => { live.textContent = t; };
const motion = () => document.documentElement.classList.contains('anim');

initEffects();
document.querySelectorAll('[data-game="dots"]').forEach((p) => initDots(p, { announce }));
document.querySelectorAll('[data-game="board"]').forEach((g) => initBoard(g, { announce, motion }));
document.querySelectorAll('[data-game="rings"]').forEach((g) => initRings(g, { announce }));
document.querySelectorAll('[data-sketch]').forEach((b) => initSketch(b, { announce }));
initBaffi({ openSheet: ui.openSheet, closeSheet: ui.closeSheet, announce });
initLines();
initNotes();

const start = ui.kFromHash(location.hash);
book.init(typeof start === 'number' ? start : 0);
