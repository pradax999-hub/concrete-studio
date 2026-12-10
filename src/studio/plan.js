// Plan model, geometry helpers, templates and a rule-based plan generator.
// Units are metres. Plan x runs right, plan y runs down (3D z).
import { CATALOG } from './catalog.js';

let _id = 0;
export const uid = (p = 'e') => `${p}${Date.now().toString(36)}${(_id++).toString(36)}`;
export const clone = (o) => JSON.parse(JSON.stringify(o));

export const DEFAULTS = { wallT: 0.25, wallH: 3.0, door: { w: 0.9, h: 2.2, sill: 0 }, window: { w: 1.6, h: 1.5, sill: 0.9 } };

export const len = (w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
export const dir = (w) => { const L = len(w) || 1; return [(w.x2 - w.x1) / L, (w.y2 - w.y1) / L]; };

export function projectOnSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / L2));
  const x = x1 + dx * t, y = y1 + dy * t;
  return { t, x, y, d: Math.hypot(px - x, py - y) };
}

export function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a / 2);
}
export function polyPerimeter(pts) { let p = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; p += Math.hypot(x2 - x1, y2 - y1); } return p; }
export function centroid(pts) {
  let x = 0, y = 0;
  for (const p of pts) { x += p[0]; y += p[1]; }
  return [x / pts.length, y / pts.length];
}
export function pointInPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Rotated rectangle corners of an item (rot in degrees, clockwise in plan).
export function itemCorners(it) {
  if (it.w == null || it.d == null) { const d = CATALOG[it.type] || { w: 1, d: 1 }; it = { ...it, w: it.w ?? d.w, d: it.d ?? d.d }; }
  const a = (it.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const x = (u * it.w) / 2, y = (v * it.d) / 2;
    return [it.x + x * c - y * s, it.y + x * s + y * c];
  });
}
export function pointInItem(x, y, it) {
  if (it.w == null || it.d == null) { const d = CATALOG[it.type] || { w: 1, d: 1 }; it = { ...it, w: it.w ?? d.w, d: it.d ?? d.d }; }
  const a = -(it.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  const dx = x - it.x, dy = y - it.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  return Math.abs(lx) <= it.w / 2 && Math.abs(ly) <= it.d / 2;
}

// Openings on a wall, clamped and sorted along it.
export function wallOpenings(plan, wall) {
  const L = len(wall);
  return plan.openings.filter(o => o.wall === wall.id).map(o => {
    const w = Math.min(o.w, L - 0.1);
    const pos = Math.max(w / 2 + 0.05, Math.min(L - w / 2 - 0.05, o.pos));
    return { ...o, w, pos, a: pos - w / 2, b: pos + w / 2 };
  }).sort((a, b) => a.a - b.a);
}

// Wall ends that meet another wall: extend by half thickness so corners close.
export function wallJoins(plan, wall) {
  const near = (x, y) => plan.walls.some(o => o.id !== wall.id && ((Math.hypot(o.x1 - x, o.y1 - y) < 0.02) || (Math.hypot(o.x2 - x, o.y2 - y) < 0.02)));
  return { a: near(wall.x1, wall.y1), b: near(wall.x2, wall.y2) };
}

export function planBounds(plan) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
  for (const w of plan.walls) { add(w.x1, w.y1); add(w.x2, w.y2); }
  for (const r of plan.rooms) for (const p of r.pts) add(p[0], p[1]);
  for (const it of plan.items) for (const p of itemCorners(it)) add(p[0], p[1]);
  if (!isFinite(x0)) return { x0: -5, y0: -5, x1: 5, y1: 5 };
  return { x0, y0, x1, y1 };
}

export function planStats(plan) {
  const wallLen = plan.walls.reduce((s, w) => s + len(w), 0);
  const area = plan.rooms.reduce((s, r) => s + polyArea(r.pts), 0);
  return { walls: plan.walls.length, wallLen, area, rooms: plan.rooms.length, items: plan.items.length, openings: plan.openings.length };
}

export function emptyPlan(name = 'План без назви') {
  return { version: 1, name, wallH: DEFAULTS.wallH, walls: [], openings: [], rooms: [], items: [] };
}

// Compact spec -> plan. walls: [x1,y1,x2,y2,t?,mat?]; chains: [[x,y],...] closed loops;
// openings: [wallIndex, pos, kind, w?, h?, sill?]; rooms: [name, floor, x, y, w, h] or [name, floor, pts];
// items: [type, x, y, rot?, {over}]
export function fromSpec(s) {
  const p = emptyPlan(s.name);
  p.wallH = s.wallH || DEFAULTS.wallH;
  const walls = [];
  for (const c of s.loops || []) {
    const t = c.t || 0.3, mat = c.mat || 'concrete';
    for (let i = 0; i < c.pts.length; i++) {
      const [x1, y1] = c.pts[i], [x2, y2] = c.pts[(i + 1) % c.pts.length];
      walls.push({ x1, y1, x2, y2, t, mat });
    }
  }
  for (const w of s.walls || []) walls.push({ x1: w[0], y1: w[1], x2: w[2], y2: w[3], t: w[4] || 0.15, mat: w[5] || 'plaster' });
  p.walls = walls.map(w => ({ id: uid('w'), h: p.wallH, ...w }));
  p.openings = (s.openings || []).map(([wi, pos, kind, w, h, sill]) => {
    const d = DEFAULTS[kind];
    return { id: uid('o'), wall: p.walls[wi].id, pos, kind, w: w ?? d.w, h: h ?? d.h, sill: sill ?? d.sill };
  });
  p.rooms = (s.rooms || []).map(r => {
    const pts = Array.isArray(r[2]) ? r[2] : [[r[2], r[3]], [r[2] + r[4], r[3]], [r[2] + r[4], r[3] + r[5]], [r[2], r[3] + r[5]]];
    return { id: uid('r'), name: r[0], floor: r[1], pts };
  });
  p.items = (s.items || []).map(([type, x, y, rot = 0, over = {}]) => { const d = CATALOG[type] || {}; return { id: uid('i'), type, x, y, rot, w: d.w, d: d.d, h: d.h, mat: d.mat, ...over }; });
  return p;
}

// Rule-based generator: splits a footprint into rooms, then places doors,
// windows and furniture by room type. Deterministic for a given seed.
export function generatePlan({ w = 14, d = 10, rooms = 5, seed = 1, name } = {}) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const MIN = 2.6;
  let cells = [{ x: 0, y: 0, w, h: d }];
  const splits = [];
  let guard = 0;
  while (cells.length < rooms && guard++ < 200) {
    cells.sort((a, b) => b.w * b.h - a.w * a.h);
    const c = cells[0];
    const vertical = c.w > c.h ? r() < 0.8 : r() < 0.2;
    const span = vertical ? c.w : c.h;
    if (span < MIN * 2) { if ((vertical ? c.h : c.w) < MIN * 2) break; continue; }
    const at = Math.round((MIN + r() * (span - MIN * 2)) * 10) / 10;
    cells.shift();
    if (vertical) {
      cells.push({ x: c.x, y: c.y, w: at, h: c.h }, { x: c.x + at, y: c.y, w: c.w - at, h: c.h });
      splits.push({ x1: c.x + at, y1: c.y, x2: c.x + at, y2: c.y + c.h });
    } else {
      cells.push({ x: c.x, y: c.y, w: c.w, h: at }, { x: c.x, y: c.y + at, w: c.w, h: c.h - at });
      splits.push({ x1: c.x, y1: c.y + at, x2: c.x + c.w, y2: c.y + at });
    }
  }
  cells.sort((a, b) => b.w * b.h - a.w * a.h);
  const names = ['Living', 'Kitchen', 'Bedroom', 'Bedroom 2', 'Study', 'Bath', 'Bedroom 3', 'Store', 'Utility'];
  const LABEL = { Living: 'Вітальня', Kitchen: 'Кухня', Bedroom: 'Спальня', 'Bedroom 2': 'Спальня 2', Study: 'Кабінет', Bath: 'Ванна', 'Bedroom 3': 'Спальня 3', Store: 'Комора', Utility: 'Пральня' };
  const floors = { Living: 'oak', Kitchen: 'terrazzo', Bath: 'travertine', Study: 'oak', Store: 'concreteSmooth', Utility: 'concreteSmooth' };
  // smallest cell becomes the bath
  const named = cells.map((c, i) => ({ ...c, name: names[i] || `Кімната ${i + 1}` }));
  if (named.length > 3) { const last = named[named.length - 1]; const bi = named.findIndex(n => n.name === 'Bath'); if (bi >= 0 && bi !== named.length - 1) { named[bi].name = last.name; last.name = 'Bath'; } }
  const spec = { name: name || `Згенерований план ${w}×${d} · зерно ${seed}`, loops: [{ pts: [[0, 0], [w, 0], [w, d], [0, d]], t: 0.3, mat: 'concrete' }], walls: [], openings: [], rooms: [], items: [] };
  for (const sp of splits) spec.walls.push([sp.x1, sp.y1, sp.x2, sp.y2, 0.12, 'plaster']);
  // doors on interior walls, windows on the outer loop
  splits.forEach((sp, i) => {
    const L = Math.hypot(sp.x2 - sp.x1, sp.y2 - sp.y1);
    spec.openings.push([4 + i, Math.min(L - 0.7, Math.max(0.7, L * (0.3 + r() * 0.4))), 'door']);
  });
  const outer = [[0, 0, w, 0], [w, 0, w, d], [w, d, 0, d], [0, d, 0, 0]];
  for (const c of named) {
    const edges = [
      c.y === 0 && [0, c.x + c.w / 2],
      c.x + c.w === w && [1, c.y + c.h / 2],
      c.y + c.h === d && [2, w - (c.x + c.w / 2)],
      c.x === 0 && [3, d - (c.y + c.h / 2)],
    ].filter(Boolean);
    const span = (e) => (e[0] % 2 === 0 ? c.w : c.h);
    for (const e of edges.slice(0, c.name === 'Living' ? 2 : 1)) {
      const ww = Math.min(span(e) - 0.8, c.name === 'Living' ? 3.2 : c.name === 'Bath' ? 0.8 : 1.6);
      if (ww > 0.6) spec.openings.push([e[0], e[1], 'window', ww, c.name === 'Living' ? 2.2 : undefined, c.name === 'Living' ? 0.2 : undefined]);
    }
    void outer;
    spec.rooms.push([LABEL[c.name] || c.name, floors[c.name] || 'oak', c.x, c.y, c.w, c.h]);
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    const fit = (t) => { const it = CATALOG[t]; return it.w < c.w - 0.6 && it.d < c.h - 0.6; };
    if (c.name === 'Living') {
      if (fit('rug')) spec.items.push(['rug', cx, cy]);
      if (fit('sofa')) spec.items.push(['sofa', cx, cy - 0.9]);
      if (fit('coffee')) spec.items.push(['coffee', cx, cy + 0.3]);
      spec.items.push(['lamp', c.x + 0.5, c.y + 0.5]);
    } else if (c.name === 'Kitchen') {
      if (fit('kitchen')) spec.items.push(['kitchen', cx, c.y + 0.5]);
      if (fit('dining') && c.h > 4) spec.items.push(['dining', cx, cy + 0.8]);
      else if (fit('island')) spec.items.push(['island', cx, cy + 0.4]);
    } else if (c.name.startsWith('Bedroom')) {
      if (fit('bed')) spec.items.push(['bed', cx, c.y + 1.2]);
      if (c.w > 3 && c.h > 3.4) spec.items.push(['wardrobe', cx, c.y + c.h - 0.45, 180]);
    } else if (c.name === 'Bath') {
      if (c.w > 2 && c.h > 1.6) spec.items.push(['bath', c.x + 1.0, c.y + 0.55]);
      spec.items.push(['basin', c.x + c.w - 0.85, c.y + c.h - 0.4, 180]);
    } else if (c.name === 'Study') {
      spec.items.push(['desk', cx, c.y + 0.5]);
      if (c.h > 3) spec.items.push(['shelf', cx, c.y + c.h - 0.3, 180]);
    }
  }
  const p = fromSpec(spec);
  // centre on origin
  for (const wl of p.walls) { wl.x1 -= w / 2; wl.x2 -= w / 2; wl.y1 -= d / 2; wl.y2 -= d / 2; }
  for (const rm of p.rooms) rm.pts = rm.pts.map(([x, y]) => [x - w / 2, y - d / 2]);
  for (const it of p.items) { it.x -= w / 2; it.y -= d / 2; }
  return p;
}

// Plans that open each lab project in the studio (simplified ground floors).
export const TEMPLATE_SPECS = {
  'brutalist-villa': {
    name: 'Бруталістська вілла · перший поверх', wallH: 3.3,
    loops: [{ pts: [[-7, -4], [7, -4], [7, 3.2], [-7, 3.2]], t: 0.3, mat: 'concrete' }],
    walls: [[-3.6, -4, -3.6, 1.2, 0.3, 'concrete'], [3.4, -4, 3.4, -0.6, 0.3, 'concreteDark'], [3.4, -0.6, 5.6, -0.6, 0.3, 'concreteDark']],
    openings: [[2, 3, 'window', 5.5, 3.0, 0.05], [2, 10, 'window', 5.5, 3.0, 0.05], [1, 5, 'door', 1.2, 2.4], [3, 3.6, 'window', 4.4, 3.0, 0.05], [4, 3.2, 'door', 1.0]],
    rooms: [['Вітальня', 'oak', -3.6, -4, 7, 7.2], ['Бібліотека', 'oak', -7, -4, 3.4, 7.2], ['Кухня', 'terrazzo', 3.4, -0.6, 3.6, 3.8], ['Ядро', 'concreteSmooth', 3.4, -4, 3.6, 3.4]],
    items: [['sofa', 0, 0.4], ['rug', 0, -0.2, 0, { w: 3.6, d: 2.6 }], ['coffee', 0, -0.4], ['dining', -0.2, -2.6], ['lamp', 2.2, -1.4], ['shelf', -5.3, -3.7, 0, { w: 3 }], ['armchair', -5.4, 0.6, 180], ['island', 5.2, 1.6, 90, { w: 2.2, d: 0.9 }], ['pool', 2, 9, 0, { w: 18, d: 4.8 }], ['tree', 11, -6], ['monolith', -9, 5]],
  },
  'concrete-residence': {
    name: 'Бетонна резиденція · зала', wallH: 3.7,
    loops: [{ pts: [[-18.6, -5.6], [18.6, -5.6], [18.6, 4], [-18.6, 4]], t: 0.4, mat: 'concrete' }],
    walls: [[-6, -5.6, -6, -1, 0.15, 'plaster'], [6, -5.6, 6, -1, 0.15, 'plaster']],
    openings: [[2, 4, 'window', 7, 3.4, 0.05], [2, 12, 'window', 7, 3.4, 0.05], [2, 18.6, 'door', 2.4, 3.0], [2, 25.2, 'window', 7, 3.4, 0.05], [2, 33, 'window', 7, 3.4, 0.05]],
    rooms: [['Вітальня', 'oak', -18.6, -5.6, 12.6, 9.6], ['Галерея', 'concreteSmooth', -6, -5.6, 12, 9.6], ['Їдальня', 'oak', 6, -5.6, 12.6, 9.6]],
    items: [['sofa', -10, -1], ['coffee', -10, 0.6], ['rug', -10, 0, 0, { w: 4, d: 3 }], ['dining', 10, -1.5], ['chair', 9, -0.8, 180], ['chair', 10, -0.8, 180], ['chair', 11, -0.8, 180], ['chair', 9, -2.2], ['chair', 10, -2.2], ['chair', 11, -2.2], ['monolith', 0, -1, 0, { h: 2.4 }], ['tree', 0, -3.5, 0, { h: 3.4 }], ['kitchen', 13, -5.1, 0], ['pool', -9.8, 9.8, 0, { w: 12, d: 2.4 }]],
  },
  'japanese-house': {
    name: 'Японський дім · головний павільйон', wallH: 2.75,
    loops: [{ pts: [[-9, -6], [9, -6], [9, 2], [-9, 2]], t: 0.25, mat: 'charred' }],
    walls: [[-3, -6, -3, -2, 0.1, 'plaster'], [4, -6, 4, 2, 0.1, 'plaster']],
    openings: [[2, 3, 'window', 4.2, 2.6, 0.05], [2, 8.5, 'window', 4.2, 2.6, 0.05], [2, 14, 'door', 1.8, 2.6], [5, 5, 'door', 0.9]],
    rooms: [['Татамі', 'hinoki', -9, -6, 6, 8], ['Зала', 'hinoki', -3, -6, 7, 8], ['Спальня', 'hinoki', 4, -6, 5, 8]],
    items: [['coffee', -0.5, -2, 0, { w: 1.8, d: 0.9, h: 0.3, mat: 'hinoki' }], ['bed', 6.5, -3.6, 0, { h: 0.3 }], ['plant', 7.8, 1, 0], ['shelf', -6, -5.7, 0, { w: 3, h: 1 }], ['tree', -12, 8, 0, { mat: 'leaf' }], ['monolith', 2, 9.5, 0, { h: 0.8, w: 1.4 }]],
  },
  'luxury-penthouse': {
    name: 'Розкішний пентхаус · рівень 1', wallH: 3.55,
    loops: [{ pts: [[-9, -7], [9, -7], [9, 6], [-9, 6]], t: 0.12, mat: 'steel' }],
    walls: [[-9, -6.6, -3, -6.6, 0.4, 'concrete'], [1, -7, 1, -3, 0.15, 'plaster']],
    openings: [[2, 4.5, 'window', 8, 3.4, 0.05], [2, 13.5, 'window', 8, 3.4, 0.05], [1, 6.5, 'window', 8, 3.4, 0.05], [3, 6.5, 'window', 8, 3.4, 0.05], [0, 14, 'door', 1.2, 2.6]],
    rooms: [['Вітальня', 'oak', -9, -7, 10, 13], ['Кухня', 'travertine', 1, -7, 8, 13]],
    items: [['rug', -3, 1, 0, { w: 4.2, d: 3 }], ['sofa', -3, -0.6], ['coffee', -3, 1.2], ['armchair', -0.4, 2.2, 110], ['armchair', -5.6, 2.2, -110], ['island', 4.5, -3.6], ['dining', 4.5, 1.6], ['chair', 3.6, 2.4, 180], ['chair', 5.4, 2.4, 180], ['chair', 3.6, 0.8], ['chair', 5.4, 0.8], ['lamp', -6.4, -1], ['plant', 7.8, 4.8], ['pool', -3, 9.2, 0, { w: 21.8, d: 3.4 }]],
  },
  'modern-interior': {
    name: 'Сучасний інтер’єр · зала', wallH: 7,
    loops: [{ pts: [[-7, -4.5], [7, -4.5], [7, 4.5], [-7, 4.5]], t: 0.3, mat: 'concreteSmooth' }],
    openings: [[1, 4.5, 'window', 8.6, 5.9, 0.3], [2, 3, 'door', 1.2, 2.6]],
    rooms: [['Вітальня-зала', 'travertine', -7, -4.5, 14, 9]],
    items: [['rug', -3.6, 0.2, 0, { w: 4.2, d: 3.2 }], ['sofa', -2.4, 0.2, 90, { w: 3 }], ['coffee', -4.2, 0.2, 90, { w: 1.5, d: 0.8 }], ['armchair', -4.6, 2.6, -150], ['lamp', -1.6, 2.4], ['dining', 4.6, -2.2, 90, { w: 2.6 }], ['chair', 4.0, -3.1, 90], ['chair', 4.0, -2.2, 90], ['chair', 4.0, -1.3, 90], ['chair', 5.2, -3.1, -90], ['chair', 5.2, -2.2, -90], ['chair', 5.2, -1.3, -90], ['stair', -0.3, -4.0, 90, { w: 1, d: 3.6, h: 3.4 }], ['plant', 6, -3.7, 0, { h: 2.4, w: 1.1 }], ['monolith', -6.2, -3.6, 0, { h: 2, w: 0.7 }]],
  },
  'experimental-landscape': {
    name: 'Експериментальний ландшафт · павільйон', wallH: 3.2,
    loops: [{ pts: [[-2.5, -6], [2.5, -6], [2.5, 1], [-2.5, 1]], t: 0.4, mat: 'concrete' }],
    openings: [[2, 2.5, 'window', 4.0, 3.0, 0.05], [1, 3.5, 'window', 5.6, 3.0, 0.05]],
    rooms: [['Павільйон', 'concreteSmooth', -2.5, -6, 5, 7]],
    items: [['monolith', 0, -3.5, 0, { h: 1.2, w: 2.4, d: 0.8 }], ['tree', -6, 4], ['tree', 6, 5], ['tree', -7, -7], ['plant', 1.6, 0, 0], ['pool', 10, 3, 0, { w: 8, d: 5 }]],
  },
  'organic-architecture': {
    name: 'Органічна вежа · типовий поверх', wallH: 3.15,
    loops: [{ pts: [[-6, -7], [6, -7], [8.5, 0], [6, 7], [-6, 7], [-8.5, 0]], t: 0.12, mat: 'steel' }],
    walls: [[-2, -2, 2, -2, 0.3, 'concrete'], [2, -2, 2, 2, 0.3, 'concrete'], [2, 2, -2, 2, 0.3, 'concrete'], [-2, 2, -2, -2, 0.3, 'concrete']],
    openings: [[0, 6, 'window', 9, 2.9, 0.05], [1, 3.7, 'window', 5.4, 2.9, 0.05], [2, 3.7, 'window', 5.4, 2.9, 0.05], [3, 6, 'window', 9, 2.9, 0.05], [4, 3.7, 'window', 5.4, 2.9, 0.05], [5, 3.7, 'window', 5.4, 2.9, 0.05], [6, 2, 'door', 1.0]],
    rooms: [['Поверх', 'oak', [[-6, -7], [6, -7], [8.5, 0], [6, 7], [-6, 7], [-8.5, 0]]], ['Ядро', 'concreteSmooth', -2, -2, 4, 4]],
    items: [['sofa', -4, 4.5, 180], ['coffee', -4, 3.3], ['desk', 4.5, -4.5], ['desk', 2.5, -4.5], ['shelf', 5.5, 4.5, 150, { w: 2 }], ['plant', -7, 0], ['plant', 7, 0], ['armchair', -5.6, -3.6, 30]],
  },
  'material-experiments': {
    name: 'Досліди з матеріалами · зала', wallH: 6,
    loops: [{ pts: [[-12, -7], [12, -7], [12, 7], [-12, 7]], t: 0.3, mat: 'concrete' }],
    openings: [[3, 7, 'window', 13, 0.8, 4.2], [2, 12, 'door', 3, 3.6]],
    rooms: [['Випробувальна зала', 'concreteDark', -12, -7, 24, 14]],
    items: [[-7.5, -3.2], [-2.5, -3.2], [2.5, -3.2], [7.5, -3.2], [-5, 1.6], [0, 1.6], [5, 1.6], [9.6, 1.6]].map(([x, y], i) => ['monolith', x, y, 0, { w: 1, d: 1, h: 1.7, mat: ['concrete', 'travertine', 'oak', 'steel', 'terrazzo', 'white', 'concreteDark', 'black'][i] }]),
  },
};

export const SAMPLE_SPEC = TEMPLATE_SPECS['brutalist-villa'];
