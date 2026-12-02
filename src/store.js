// Memoria locale del lettore (solo su questo dispositivo).
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { v == null || v === '' ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* ignora */ } },
  json(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  setJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } },
};

export const SPAZIO = 'us:spazio-di-mezzo';
export const getSpazio = () => store.get(SPAZIO) || '';
export function setSpazio(v) {
  store.set(SPAZIO, v);
  dispatchEvent(new CustomEvent('us:spazio'));
}
export const onSpazio = (fn) => addEventListener('us:spazio', fn);
export const short = (v, n) => (v.length > n ? `${v.slice(0, n - 1)}…` : v);

// Il fattore di scala della pagina (le coordinate dei giochi sono in px di pagina)
export const pageScale = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--s')) || 1;
export const isFlow = () => document.documentElement.classList.contains('m-flow');
