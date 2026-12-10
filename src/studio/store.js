// Studio state with undo/redo and local autosave.
import { useSyncExternalStore } from 'react';
import { fromSpec, SAMPLE_SPEC, DEFAULTS, uid } from './plan.js';
import { CATALOG, SETS, isSurface } from './catalog.js';
import { designPlan, designByKey } from './rooms.js';
import { store as ls } from '../lib/hooks.js';

const KEY = 'concrete-studio:plan:v1';
const PREFS = 'concrete-studio:prefs:v1';
const listeners = new Set();
const saved = localize(ls.get(KEY, null));

// Plans saved before the Ukrainian version: translate default names, keep the data.
function localize(p) {
  if (!p?.rooms) return p;
  const R = { Living: 'Вітальня', Library: 'Бібліотека', Kitchen: 'Кухня', Core: 'Ядро', Gallery: 'Галерея', Dining: 'Їдальня', Tatami: 'Татамі', Hall: 'Зала', Sleep: 'Спальня', 'Living hall': 'Вітальня-зала', Pavilion: 'Павільйон', Floor: 'Поверх', 'Test hall': 'Випробувальна зала', Bedroom: 'Спальня', 'Bedroom 2': 'Спальня 2', 'Bedroom 3': 'Спальня 3', Study: 'Кабінет', Bath: 'Ванна', Store: 'Комора', Utility: 'Пральня' };
  const N = { 'Brutalist Villa · ground floor': 'Бруталістська вілла · перший поверх', 'Concrete Residence · hall': 'Бетонна резиденція · зала', 'Japanese House · main pavilion': 'Японський дім · головний павільйон', 'Luxury Penthouse · level 1': 'Розкішний пентхаус · рівень 1', 'Modern Interior · hall': 'Сучасний інтер’єр · зала', 'Experimental Landscape · summit pavilion': 'Експериментальний ландшафт · павільйон', 'Organic Tower · typical floor': 'Органічна вежа · типовий поверх', 'Material Experiments · test hall': 'Досліди з матеріалами · зала', 'Untitled plan': 'План без назви' };
  const name = N[p.name] || p.name.replace(/^Generated (.+) · seed (\d+)$/, 'Згенерований план $1 · зерно $2');
  return { ...p, name, rooms: p.rooms.map(r => ({ ...r, name: R[r.name] || r.name.replace(/^Room (\d+)$/, 'Кімната $1') })) };
}
const prefs = ls.get(PREFS, {});

let S = {
  plan: saved?.walls ? saved : fromSpec(SAMPLE_SPEC),
  sel: null,
  tool: 'select',
  view: prefs.view || 'split',
  snap: prefs.snap ?? true,
  ortho: prefs.ortho ?? true,
  grid: prefs.grid || 0.1,
  dims: prefs.dims ?? true,
  wallT: prefs.wallT || DEFAULTS.wallT,
  wallMat: prefs.wallMat || 'concrete',
  itemType: 'sofa',
  setKey: 'terrace',
  designKey: 'kitchen-island',
  libCat: 'exterior',
  hour: prefs.hour ?? 15.5,
  mode: 'render',
  cut: false,
  tab: 'inspect',
  past: [],
  future: [],
  savedAt: saved ? 'restored' : null,
  fitToken: 1,
  cursor: null,
  zoom: 1,
  toast: null,
};

export const get = () => S;
export function set(patch) {
  S = { ...S, ...(typeof patch === 'function' ? patch(S) : patch) };
  for (const f of listeners) f();
  if ('view' in patch || 'snap' in patch || 'grid' in patch || 'dims' in patch || 'hour' in patch || 'ortho' in patch || 'wallT' in patch || 'wallMat' in patch) {
    ls.set(PREFS, { view: S.view, snap: S.snap, grid: S.grid, dims: S.dims, hour: S.hour, ortho: S.ortho, wallT: S.wallT, wallMat: S.wallMat });
  }
}
const sub = (f) => { listeners.add(f); return () => listeners.delete(f); };
export const useStudio = (sel) => useSyncExternalStore(sub, () => sel(S));

const copy = (p) => (typeof structuredClone === 'function' ? structuredClone(p) : JSON.parse(JSON.stringify(p)));
let saveT = null;
function scheduleSave() {
  clearTimeout(saveT);
  saveT = setTimeout(() => { ls.set(KEY, S.plan); set({ savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) }); }, 400);
}

export function commit(fn) {
  const before = S.plan;
  const plan = copy(before);
  fn(plan);
  set({ plan, past: [...S.past.slice(-99), before], future: [] });
  scheduleSave();
}

let base = null;
export function beginEdit() { base = S.plan; }
export function liveEdit(fn) { const plan = copy(S.plan); fn(plan); set({ plan }); }
export function endEdit() {
  if (base && base !== S.plan) { set({ past: [...S.past.slice(-99), base], future: [] }); scheduleSave(); }
  base = null;
}
export function cancelEdit() { if (base) set({ plan: base }); base = null; }

export function undo() {
  if (!S.past.length) return;
  const prev = S.past[S.past.length - 1];
  set({ plan: prev, past: S.past.slice(0, -1), future: [S.plan, ...S.future], sel: null });
  scheduleSave();
}
export function redo() {
  if (!S.future.length) return;
  const nxt = S.future[0];
  set({ plan: nxt, future: S.future.slice(1), past: [...S.past, S.plan], sel: null });
  scheduleSave();
}

export function loadPlan(plan, label) {
  set({ plan, past: [...S.past.slice(-99), S.plan], future: [], sel: null, fitToken: S.fitToken + 1 });
  scheduleSave();
  if (label) toast(label);
}

let toastT;
export function toast(msg) { clearTimeout(toastT); set({ toast: msg }); toastT = setTimeout(() => set({ toast: null }), 2600); }

export function removeSel() {
  const s = S.sel;
  if (!s) return;
  commit(p => {
    if (s.kind === 'wall') { p.walls = p.walls.filter(w => w.id !== s.id); p.openings = p.openings.filter(o => o.wall !== s.id); }
    if (s.kind === 'opening') p.openings = p.openings.filter(o => o.id !== s.id);
    if (s.kind === 'item') p.items = p.items.filter(i => i.id !== s.id);
    if (s.kind === 'room') p.rooms = p.rooms.filter(r => r.id !== s.id);
  });
  set({ sel: null });
}

export function findSel(plan, sel) {
  if (!sel) return null;
  const list = { wall: plan.walls, opening: plan.openings, item: plan.items, room: plan.rooms }[sel.kind];
  return list?.find(e => e.id === sel.id) || null;
}

// Place one catalogue object, or a whole set, centred on x/y (plan metres).
export function placeItem(type, x, y) {
  const def = CATALOG[type];
  if (!def) return;
  const id = uid('i');
  commit(p => p.items.push({ id, type, x, y, rot: 0, w: def.w, d: def.d, h: def.h, mat: def.mat }));
  set({ sel: { kind: 'item', id }, tool: 'select', tab: 'inspect' });
}

export function setItems(key, x, y) {
  const st = SETS[key];
  if (!st) return [];
  return st.items.map(([type, dx, dy, rot = 0, over = {}]) => {
    const def = CATALOG[type];
    return { id: uid('i'), type, x: x + dx, y: y + dy, rot, w: def.w, d: def.d, h: def.h, mat: def.mat, ...over };
  }).sort((a, b) => isSurface(b.type) - isSurface(a.type));
}

export function placeSet(key, x, y) {
  const items = setItems(key, x, y);
  if (!items.length) return;
  commit(p => {
    const surf = items.filter(i => isSurface(i.type));
    const rest = items.filter(i => !isSurface(i.type));
    p.items = [...surf, ...p.items, ...rest];
  });
  set({ sel: null, tool: 'select', tab: 'library' });
  toast(`${SETS[key].name}: розміщено ${plural(items.length, ['об’єкт', 'об’єкти', 'об’єктів'])}`);
}

export function plural(n, [one, few, many]) {
  const m10 = n % 10, m100 = n % 100;
  const w = m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
  return `${n} ${w}`;
}

// Place a whole designed room (walls, floor, openings, furniture) centred on x/y.
export function placeDesign(key, x, y) {
  const dz = designByKey[key];
  if (!dz) return;
  const add = designPlan(key, x, y);
  commit(p => {
    p.walls.push(...add.walls.map(w => ({ ...w, h: p.wallH || w.h })));
    p.openings.push(...add.openings);
    p.rooms.push(...add.rooms);
    p.items.push(...add.items);
  });
  set({ sel: { kind: 'room', id: add.rooms[0].id }, tool: 'select', tab: 'inspect' });
  toast(`${dz.name}: додано ${plural(add.items.length, ['предмет', 'предмети', 'предметів'])}`);
}
