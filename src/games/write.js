// Righe e fogli su cui scrivere: si salvano sul dispositivo del lettore.
import { store } from '../store.js';

export function initLines() {
  document.querySelectorAll('[data-line]').forEach((line) => {
    const key = `us:riga-${line.dataset.line}`;
    if (getComputedStyle(line).position === 'static') line.style.position = 'relative';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'line-input';
    input.dataset.ui = '';
    input.maxLength = 120;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', label(line));
    input.value = store.get(key) || '';
    input.addEventListener('input', () => store.set(key, input.value));
    ['pointerdown', 'keydown'].forEach((ev) => input.addEventListener(ev, (e) => e.stopPropagation()));
    line.appendChild(input);
  });
}

function label(line) {
  // la prima etichetta di testo che precede la riga (es. «Sul posto · tre cose…», «La differenza»)
  let n = line.previousElementSibling;
  if (n && /^\d$/.test(n.textContent.trim())) return `Riga ${n.textContent.trim()}`;
  for (let el = line; el && !el.matches('section'); el = el.parentElement) {
    for (let s = el.previousElementSibling; s; s = s.previousElementSibling) {
      const t = s.textContent.replace(/\s+/g, ' ').trim();
      if (t && t.length < 80) return t;
    }
  }
  return 'Riga da scrivere';
}

export function initNotes() {
  document.querySelectorAll('[data-write]').forEach((box) => {
    const key = `us:appunti-${box.dataset.write}`;
    const ta = document.createElement('textarea');
    ta.className = 'note-area';
    ta.dataset.ui = '';
    ta.maxLength = 1200;
    ta.setAttribute('aria-label', box.querySelector('p')?.textContent.trim() || 'Appunti');
    ta.value = store.get(key) || '';
    ta.addEventListener('input', () => store.set(key, ta.value));
    ['pointerdown', 'keydown', 'wheel'].forEach((ev) => ta.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
    box.appendChild(ta);
  });
}
