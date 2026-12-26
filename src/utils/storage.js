import { byId } from '../data/fragrances.js';

// The bag and wishlist live in this browser only.
const KEY = 'scent-station.v1';
const listeners = new Set();
let state = { bag: [], saved: [] };

try {
  const raw = JSON.parse(localStorage.getItem(KEY));
  if (raw) {
    const valid = (l) => byId[l?.id]?.sizes[l.size] && Number.isInteger(l.qty) && l.qty > 0;
    state = { bag: (raw.bag ?? []).filter(valid), saved: (raw.saved ?? []).filter((id) => byId[id]) };
  }
} catch { /* storage blocked or damaged: start empty */ }

function commit() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep it in memory */ }
  listeners.forEach((f) => f());
}

export const MAX = 10;
export const price = (l) => byId[l.id].sizes[l.size][1];
export const shop = {
  get lines() { return state.bag; },
  get saved() { return state.saved; },
  get count() { return state.bag.reduce((n, l) => n + l.qty, 0); },
  get subtotal() { return state.bag.reduce((n, l) => n + l.qty * price(l), 0); },
  isSaved: (id) => state.saved.includes(id),
  add(id, size = 0, qty = 1) {
    const line = state.bag.find((l) => l.id === id && l.size === size);
    if (line) line.qty = Math.min(MAX, line.qty + qty);
    else state.bag.push({ id, size, qty: Math.min(MAX, qty) });
    commit();
  },
  setQty(id, size, qty) {
    const line = state.bag.find((l) => l.id === id && l.size === size);
    if (!line) return;
    if (qty < 1) state.bag = state.bag.filter((l) => l !== line);
    else line.qty = Math.min(MAX, qty);
    commit();
  },
  toggleSaved(id) {
    state.saved = state.saved.includes(id) ? state.saved.filter((x) => x !== id) : [...state.saved, id];
    commit();
    return state.saved.includes(id);
  },
  onChange(f) { listeners.add(f); f(); },
};
