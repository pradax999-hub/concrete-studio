import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { get, set, useStudio, commit, beginEdit, liveEdit, endEdit, cancelEdit, toast, placeItem, placeSet, setItems, placeDesign } from './store.js';
import { designPlan } from './rooms.js';
import { isSurface, SETS } from './catalog.js';
import { uid, len, projectOnSeg, polyArea, centroid, pointInPoly, pointInItem, planBounds, DEFAULTS } from './plan.js';
import { wallPolys, itemSymbol, SURFACE_FILL } from './planSvg.js';
import { CATALOG } from './catalog.js';

const INK = '#e9e6df', MUTE = '#777', SEL = '#ffffff';
const ns = { vectorEffect: 'non-scaling-stroke' };
const fmt = (v) => v.toFixed(2).replace('.', ',');

export const HINTS = {
  select: 'Клік — вибрати · перетягнути — перемістити · тягніть порожнє місце, щоб рухати план · Delete — видалити',
  pan: 'Тягніть, щоб рухати план · коліщатко або щипок — масштаб',
  wall: 'Клік — початок стіни · клік — продовжити · подвійний клік, Enter або Esc — завершити',
  room: 'Протягніть прямокутник: додається кімната та чотири стіни',
  door: 'Клікніть по стіні, щоб поставити двері',
  window: 'Клікніть по стіні, щоб поставити вікно',
  item: 'Клікніть по плану, щоб поставити об’єкт · працює і в 3D',
  set: 'Клікніть, щоб поставити весь набір · працює і в 3D',
  design: 'Клікніть, щоб поставити кімнату з меблями · працює і в 3D',
  measure: 'Протягніть, щоб виміряти відстань',
};

export default function Plan2D() {
  const plan = useStudio(s => s.plan);
  const sel = useStudio(s => s.sel);
  const tool = useStudio(s => s.tool);
  const dims = useStudio(s => s.dims);
  const fitToken = useStudio(s => s.fitToken);
  const itemType = useStudio(s => s.itemType);
  const gridSize = useStudio(s => s.grid);
  const svgRef = useRef(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const [vp, setVp] = useState({ s: 30, x: 400, y: 300 });
  const vpRef = useRef(vp); vpRef.current = vp;
  const [hover, setHover] = useState(null);
  const [hoverHit, setHoverHit] = useState(null);
  const [draft, setDraft] = useState(null);
  const draftRef = useRef(draft); draftRef.current = draft;
  const [measure, setMeasure] = useState(null);
  const ptrs = useRef(new Map());
  const g = useRef(null);
  const space = useRef(false);

  // size + fit
  useLayoutEffect(() => {
    const el = svgRef.current.parentElement;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  const fit = () => {
    const b = planBounds(get().plan);
    const pad = 70;
    const s = Math.max(4, Math.min(200, Math.min((size.w - pad * 2) / Math.max(1, b.x1 - b.x0), (size.h - pad * 2) / Math.max(1, b.y1 - b.y0))));
    setVp({ s, x: size.w / 2 - ((b.x0 + b.x1) / 2) * s, y: size.h / 2 - ((b.y0 + b.y1) / 2) * s });
  };
  const touched = useRef(false);
  useEffect(() => { touched.current = false; }, [fitToken]);
  useEffect(() => { if (size.w > 10 && !touched.current) fit(); }, [fitToken, size.w, size.h]);
  useEffect(() => { const f = () => fit(); window.addEventListener('studio:fit', f); return () => window.removeEventListener('studio:fit', f); });
  useEffect(() => { set({ zoom: vp.s }); }, [vp.s]);
  useEffect(() => { setDraft(null); setMeasure(null); set({ hint: HINTS[tool] }); }, [tool]);
  useEffect(() => {
    const k = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      if (e.code === 'Space') space.current = e.type === 'keydown';
      if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'Enter') && draftRef.current) { setDraft(null); e.stopPropagation(); }
    };
    window.addEventListener('keydown', k, true); window.addEventListener('keyup', k, true);
    return () => { window.removeEventListener('keydown', k, true); window.removeEventListener('keyup', k, true); };
  }, []);

  // wheel zoom around cursor
  useEffect(() => {
    const el = svgRef.current;
    const wheel = (e) => {
      e.preventDefault();
      touched.current = true;
      const r = el.getBoundingClientRect();
      const cx = e.clientX - r.left, cy = e.clientY - r.top;
      setVp(v => {
        if (e.ctrlKey || !e.deltaX) {
          const s = Math.max(4, Math.min(400, v.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
          return { s, x: cx - (cx - v.x) * (s / v.s), y: cy - (cy - v.y) * (s / v.s) };
        }
        return { ...v, x: v.x - e.deltaX, y: v.y - e.deltaY };
      });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const toWorld = (cx, cy) => { const r = svgRef.current.getBoundingClientRect(); const v = vpRef.current; return { x: (cx - r.left - v.x) / v.s, y: (cy - r.top - v.y) / v.s }; };
  const X = (x) => x * vp.s + vp.x, Y = (y) => y * vp.s + vp.y;

  function snapPoint(w, from, skip = []) {
    const S = get(), s = vpRef.current.s, p = S.plan;
    let best = null, bd = 12 / s;
    for (const wl of p.walls) for (const [e, x, y] of [['1', wl.x1, wl.y1], ['2', wl.x2, wl.y2]]) {
      if (skip.some(k => k.id === wl.id && k.end === e)) continue;
      const d = Math.hypot(w.x - x, w.y - y);
      if (d < bd) { bd = d; best = { x, y, kind: 'end' }; }
    }
    if (best) return best;
    let x = w.x, y = w.y, kind = null, gx = null, gy = null;
    if (from && S.ortho) {
      const dx = x - from.x, dy = y - from.y, L = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx), step = Math.PI / 4, sn = Math.round(a / step) * step;
      if (Math.abs(a - sn) < 0.12 && L > 0) {
        const LL = S.snap ? Math.round(L / S.grid) * S.grid : L;
        return { x: from.x + Math.cos(sn) * LL, y: from.y + Math.sin(sn) * LL, kind: 'angle' };
      }
    }
    if (S.snap) { x = Math.round(x / S.grid) * S.grid; y = Math.round(y / S.grid) * S.grid; kind = 'grid'; }
    const tol = 6 / s;
    for (const wl of p.walls) for (const [ex, ey] of [[wl.x1, wl.y1], [wl.x2, wl.y2]]) {
      if (gx == null && Math.abs(x - ex) < tol) { x = ex; gx = ex; }
      if (gy == null && Math.abs(y - ey) < tol) { y = ey; gy = ey; }
    }
    return { x, y, kind, gx, gy };
  }

  function hitTest(w) {
    const S = get(), p = S.plan, s = vpRef.current.s, tol = 8 / s;
    const sl = S.sel;
    if (sl?.kind === 'wall') {
      const wl = p.walls.find(x => x.id === sl.id);
      if (wl) for (const [e, x, y] of [['1', wl.x1, wl.y1], ['2', wl.x2, wl.y2]]) if (Math.hypot(w.x - x, w.y - y) < 11 / s) return { kind: 'wall-end', id: wl.id, end: e };
    }
    if (sl?.kind === 'room') {
      const r = p.rooms.find(x => x.id === sl.id);
      if (r) for (let i = 0; i < r.pts.length; i++) if (Math.hypot(w.x - r.pts[i][0], w.y - r.pts[i][1]) < 11 / s) return { kind: 'room-vert', id: r.id, i };
    }
    if (sl?.kind === 'item') {
      const it = p.items.find(x => x.id === sl.id);
      if (it) { const h = rotHandle(it, s); if (Math.hypot(w.x - h[0], w.y - h[1]) < 12 / s) return { kind: 'item-rot', id: it.id }; }
    }
    for (const o of p.openings) {
      const wl = p.walls.find(x => x.id === o.wall);
      if (!wl) continue;
      const pr = projectOnSeg(w.x, w.y, wl.x1, wl.y1, wl.x2, wl.y2);
      const at = pr.t * len(wl);
      if (pr.d < wl.t / 2 + tol && Math.abs(at - o.pos) < o.w / 2) return { kind: 'opening', id: o.id };
    }
    for (let i = p.items.length - 1; i >= 0; i--) if (!isSurface(p.items[i].type) && pointInItem(w.x, w.y, p.items[i])) return { kind: 'item', id: p.items[i].id };
    for (const wl of p.walls) if (projectOnSeg(w.x, w.y, wl.x1, wl.y1, wl.x2, wl.y2).d < wl.t / 2 + tol) return { kind: 'wall', id: wl.id };
    for (let i = p.items.length - 1; i >= 0; i--) if (isSurface(p.items[i].type) && pointInItem(w.x, w.y, p.items[i])) return { kind: 'item', id: p.items[i].id };
    const rooms = p.rooms.filter(r => pointInPoly(w.x, w.y, r.pts)).sort((a, b) => polyArea(a.pts) - polyArea(b.pts));
    if (rooms[0]) return { kind: 'room', id: rooms[0].id };
    return null;
  }

  const coincident = (p, x, y) => {
    const out = [];
    for (const wl of p.walls) {
      if (Math.hypot(wl.x1 - x, wl.y1 - y) < 0.01) out.push({ id: wl.id, end: '1' });
      if (Math.hypot(wl.x2 - x, wl.y2 - y) < 0.01) out.push({ id: wl.id, end: '2' });
    }
    return out;
  };
  const setEnd = (p, k, x, y) => { const wl = p.walls.find(w => w.id === k.id); if (!wl) return; if (k.end === '1') { wl.x1 = x; wl.y1 = y; } else { wl.x2 = x; wl.y2 = y; } };

  function startDrag(hit, w) {
    const p = get().plan;
    const o = { hit, w };
    if (hit.kind === 'item' || hit.kind === 'item-rot') o.item = { ...p.items.find(i => i.id === hit.id) };
    if (hit.kind === 'wall') {
      const wl = p.walls.find(x => x.id === hit.id);
      o.ends = [...coincident(p, wl.x1, wl.y1).map(k => ({ ...k, x: wl.x1, y: wl.y1 })), ...coincident(p, wl.x2, wl.y2).map(k => ({ ...k, x: wl.x2, y: wl.y2 }))];
    }
    if (hit.kind === 'wall-end') {
      const wl = p.walls.find(x => x.id === hit.id);
      const [x, y] = hit.end === '1' ? [wl.x1, wl.y1] : [wl.x2, wl.y2];
      o.ends = coincident(p, x, y);
      o.from = hit.end === '1' ? { x: wl.x2, y: wl.y2 } : { x: wl.x1, y: wl.y1 };
    }
    if (hit.kind === 'room' || hit.kind === 'room-vert') o.pts = p.rooms.find(r => r.id === hit.id).pts.map(q => [...q]);
    return o;
  }

  function applyDrag(o, w, e) {
    const S = get();
    const sn = (v) => (S.snap ? Math.round(v / S.grid) * S.grid : v);
    const dx = sn(w.x - o.w.x), dy = sn(w.y - o.w.y);
    const { hit } = o;
    liveEdit(p => {
      if (hit.kind === 'item') { const it = p.items.find(i => i.id === hit.id); it.x = o.item.x + dx; it.y = o.item.y + dy; }
      if (hit.kind === 'item-rot') {
        const it = p.items.find(i => i.id === hit.id);
        let a = Math.atan2(w.y - it.y, w.x - it.x) * 180 / Math.PI + 90;
        if (!e.altKey) a = Math.round(a / 15) * 15;
        it.rot = ((a % 360) + 360) % 360;
      }
      if (hit.kind === 'wall') for (const k of o.ends) setEnd(p, k, k.x + dx, k.y + dy);
      if (hit.kind === 'wall-end') { const q = snapPoint(w, o.from, o.ends); for (const k of o.ends) setEnd(p, k, q.x, q.y); }
      if (hit.kind === 'opening') {
        const op = p.openings.find(x => x.id === hit.id), wl = p.walls.find(x => x.id === op.wall);
        const pr = projectOnSeg(w.x, w.y, wl.x1, wl.y1, wl.x2, wl.y2);
        op.pos = Math.round(pr.t * len(wl) * 20) / 20;
      }
      if (hit.kind === 'room') { const r = p.rooms.find(x => x.id === hit.id); r.pts = o.pts.map(([x, y]) => [x + dx, y + dy]); }
      if (hit.kind === 'room-vert') { const r = p.rooms.find(x => x.id === hit.id); const q = snapPoint(w); r.pts[hit.i] = [q.x, q.y]; }
    });
  }

  function tap(w, e) {
    const S = get();
    if (tool === 'wall') {
      const d = draftRef.current;
      const q = snapPoint(w, d?.a);
      if (!d) { setDraft({ type: 'wall', a: q, first: q }); return; }
      if (Math.hypot(q.x - d.a.x, q.y - d.a.y) < 0.05) return;
      const id = uid('w');
      commit(p => p.walls.push({ id, x1: d.a.x, y1: d.a.y, x2: q.x, y2: q.y, t: S.wallT, h: p.wallH, mat: S.wallMat }));
      if (Math.hypot(q.x - d.first.x, q.y - d.first.y) < 0.01) setDraft(null); else setDraft({ ...d, a: q });
      return;
    }
    if (tool === 'door' || tool === 'window') {
      const s = vpRef.current.s;
      let best = null, bd = Math.max(0.6, 18 / s);
      for (const wl of S.plan.walls) { const pr = projectOnSeg(w.x, w.y, wl.x1, wl.y1, wl.x2, wl.y2); if (pr.d < bd) { bd = pr.d; best = { wl, pr }; } }
      if (!best) { toast('Клікніть ближче до стіни'); return; }
      const D = DEFAULTS[tool], L = len(best.wl);
      if (L < 0.8) { toast('Ця стіна закоротка'); return; }
      const id = uid('o');
      commit(p => p.openings.push({ id, wall: best.wl.id, kind: tool, pos: Math.round(best.pr.t * L * 20) / 20, w: Math.min(D.w, L - 0.2), h: D.h, sill: D.sill }));
      set({ sel: { kind: 'opening', id }, tab: 'inspect' });
      return;
    }
    if (tool === 'item') { const q = snapPoint(w); placeItem(S.itemType, q.x, q.y); }
    if (tool === 'set') { const q = snapPoint(w); placeSet(S.setKey, q.x, q.y); }
    if (tool === 'design') { const q = snapPoint(w); placeDesign(S.designKey, q.x, q.y); }
  }

  function addRoom(a, b) {
    const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
    if ((x1 - x0) < 0.6 || (y1 - y0) < 0.6) return;
    const S = get();
    const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const id = uid('r');
    commit(p => {
      p.rooms.push({ id, name: `Кімната ${p.rooms.length + 1}`, floor: 'oak', pts });
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % 4];
        const covered = p.walls.some(wl => projectOnSeg(ax, ay, wl.x1, wl.y1, wl.x2, wl.y2).d < 0.02 && projectOnSeg(bx, by, wl.x1, wl.y1, wl.x2, wl.y2).d < 0.02);
        if (!covered) p.walls.push({ id: uid('w'), x1: ax, y1: ay, x2: bx, y2: by, t: S.wallT, h: p.wallH, mat: S.wallMat });
      }
    });
    set({ sel: { kind: 'room', id }, tab: 'inspect' });
  }

  // pointer handling -------------------------------------------------------
  const down = (e) => {
    svgRef.current.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2) {
      if (g.current?.began) cancelEdit();
      const [a, b] = [...ptrs.current.values()];
      g.current = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y), c0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, vp0: { ...vpRef.current } };
      setDraft(d => (d?.type === 'wall' ? d : null));
      return;
    }
    if (ptrs.current.size > 2) return;
    const w = toWorld(e.clientX, e.clientY);
    const base = { cx: e.clientX, cy: e.clientY, w, vp0: { ...vpRef.current }, moved: false };
    if (e.button === 1 || e.button === 2 || tool === 'pan' || space.current) { g.current = { type: 'pan', ...base }; return; }
    if (tool === 'select') {
      const hit = hitTest(w);
      if (hit) {
        const k = hit.kind.startsWith('wall') ? 'wall' : hit.kind.startsWith('room') ? 'room' : hit.kind.startsWith('item') ? 'item' : 'opening';
        set({ sel: { kind: k, id: hit.id }, tab: 'inspect' });
        g.current = { type: 'drag', ...base, drag: startDrag(hit, w) };
      } else { set({ sel: null }); g.current = { type: 'pan', ...base }; }
      return;
    }
    if (tool === 'room' || tool === 'measure') { const q = snapPoint(w); g.current = { type: tool, ...base, a: q }; return; }
    if (e.pointerType !== 'mouse') setHover(snapPoint(w, draftRef.current?.type === 'wall' ? draftRef.current.a : null));
    g.current = { type: 'tap', ...base };
  };

  const move = (e) => {
    if (ptrs.current.has(e.pointerId)) ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const w = toWorld(e.clientX, e.clientY);
    const G = g.current;
    if (G?.type === 'pinch') {
      if (ptrs.current.size < 2) return;
      const [a, b] = [...ptrs.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const r = svgRef.current.getBoundingClientRect();
      touched.current = true;
      const v0 = G.vp0, s = Math.max(4, Math.min(400, v0.s * d / G.d0));
      const c0x = G.c0.x - r.left, c0y = G.c0.y - r.top;
      setVp({ s, x: c.x - r.left - (c0x - v0.x) * (s / v0.s), y: c.y - r.top - (c0y - v0.y) * (s / v0.s) });
      return;
    }
    if (!G) {
      const d = draftRef.current;
      if (['wall', 'room', 'measure', 'door', 'window', 'item', 'set', 'design'].includes(tool)) setHover(snapPoint(w, d?.type === 'wall' ? d.a : null));
      if (tool === 'select' && e.pointerType === 'mouse') setHoverHit(hitTest(w));
      set({ cursor: w });
      return;
    }
    if (!G.moved && Math.hypot(e.clientX - G.cx, e.clientY - G.cy) > 5) G.moved = true;
    if (!G.moved) return;
    if (G.type === 'pan' || G.type === 'tap') { touched.current = true; setVp({ ...G.vp0, x: G.vp0.x + e.clientX - G.cx, y: G.vp0.y + e.clientY - G.cy }); return; }
    if (G.type === 'drag') { if (!G.began) { beginEdit(); G.began = true; } applyDrag(G.drag, w, e); set({ cursor: w }); return; }
    if (G.type === 'room' || G.type === 'measure') { const q = snapPoint(w, G.type === 'measure' ? G.a : null); setDraft({ type: G.type, a: G.a, b: q }); }
  };

  const up = (e) => {
    ptrs.current.delete(e.pointerId);
    const G = g.current;
    if (!G) return;
    if (G.type === 'pinch') { if (ptrs.current.size === 0) g.current = null; return; }
    const w = toWorld(e.clientX, e.clientY);
    if (G.type === 'tap' && !G.moved) tap(w, e);
    if (G.type === 'drag' && G.began) endEdit();
    if (G.type === 'room' && draftRef.current?.type === 'room') { addRoom(G.a, draftRef.current.b); setDraft(null); }
    if (G.type === 'measure' && draftRef.current?.type === 'measure') { setMeasure(draftRef.current); setDraft(null); }
    g.current = null;
  };

  // drawing -------------------------------------------------------------------
  const NICE = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10, 20, 50];
  const grid = useMemo(() => {
    const step = NICE.find(n => n >= gridSize - 1e-9 && n * vp.s >= 9) || 50;
    const major = NICE.find(n => n >= Math.max(1, step * 4)) || 100;
    const x0 = -vp.x / vp.s, y0 = -vp.y / vp.s, x1 = (size.w - vp.x) / vp.s, y1 = (size.h - vp.y) / vp.s;
    let mi = '', ma = '';
    const lines = (st) => {
      let d = '';
      for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) d += `M${X(x).toFixed(1)} 0V${size.h}`;
      for (let y = Math.ceil(y0 / st) * st; y <= y1; y += st) d += `M0 ${Y(y).toFixed(1)}H${size.w}`;
      return d;
    };
    if ((x1 - x0) / step < 400) mi = lines(step);
    if ((x1 - x0) / major < 400) ma = lines(major);
    return { mi, ma, major };
  }, [vp, size, gridSize]);

  const wallData = useMemo(() => plan.walls.map(w => ({ w, wp: wallPolys(plan, w) })), [plan]);
  const isSel = (k, id) => sel?.kind === k && sel?.id === id;
  const isHov = (k, id) => hoverHit && ((hoverHit.kind === k || hoverHit.kind.startsWith(k)) && hoverHit.id === id);
  const selItem = sel?.kind === 'item' ? plan.items.find(i => i.id === sel.id) : null;
  const selWall = sel?.kind === 'wall' ? plan.walls.find(i => i.id === sel.id) : null;
  const selRoom = sel?.kind === 'room' ? plan.rooms.find(i => i.id === sel.id) : null;
  const cursor = tool === 'select' ? (hoverHit ? 'move' : 'default') : tool === 'pan' ? 'grab' : 'crosshair';
  const setKey = useStudio(s => s.setKey);
  const designKey = useStudio(s => s.designKey);
  const ghostRoom = tool === 'design' && hover ? designPlan(designKey, hover.x, hover.y) : null;
  const ghosts = !hover ? [] : tool === 'item' ? [{ ...CATALOG[itemType], type: itemType, x: hover.x, y: hover.y, rot: 0 }] : tool === 'set' ? setItems(setKey, hover.x, hover.y) : ghostRoom ? ghostRoom.items : [];
  const items = useMemo(() => [...plan.items.filter(i => isSurface(i.type)), ...plan.items.filter(i => !isSurface(i.type))], [plan.items]);

  return (
    <div className="p2d">
      <svg ref={svgRef} width={size.w} height={size.h} style={{ cursor, touchAction: 'none' }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onDoubleClick={() => setDraft(null)} onContextMenu={(e) => e.preventDefault()} onPointerLeave={() => { setHover(null); setHoverHit(null); }} role="application" aria-label="Полотно плану">
        <rect width={size.w} height={size.h} fill="#0b0b0b" />
        <path d={grid.mi} stroke="#161616" strokeWidth="1" />
        <path d={grid.ma} stroke="#232323" strokeWidth="1" />
        <path d={`M${X(0)} 0V${size.h}M0 ${Y(0)}H${size.w}`} stroke="#2c2c2c" strokeWidth="1" />
        <g transform={`translate(${vp.x} ${vp.y}) scale(${vp.s})`}>
          {plan.rooms.map(r => (
            <polygon key={r.id} points={r.pts.map(p => p.join(',')).join(' ')} fill={isSel('room', r.id) ? '#1d1d1d' : isHov('room', r.id) ? '#161616' : '#121212'} stroke={isSel('room', r.id) ? SEL : '#3a3a3a'} strokeWidth="1" strokeDasharray="4 4" {...ns} />
          ))}
          {items.map(it => {
            const sym = itemSymbol(it);
            const on = isSel('item', it.id), hv = isHov('item', it.id);
            const sf = SURFACE_FILL[it.type];
            return (
              <g key={it.id} transform={`translate(${it.x} ${it.y}) rotate(${it.rot || 0})`}>
                {sf !== 'none' && <rect x={-sym.w / 2} y={-sym.d2 / 2} width={sym.w} height={sym.d2} fill={on ? '#262626' : sf || '#141414'} />}
                <path d={sym.d} fill="none" stroke={on ? SEL : hv ? '#cfcac2' : '#8d8a84'} strokeWidth="1" {...ns} />
              </g>
            );
          })}
          {wallData.map(({ w, wp }) => (
            <g key={w.id}>
              {wp.solids.map((poly, i) => <polygon key={i} points={poly.map(p => p.join(',')).join(' ')} fill={isSel('wall', w.id) ? '#ffffff' : isHov('wall', w.id) ? '#ffffff' : INK} stroke={isSel('wall', w.id) ? '#000' : 'none'} strokeWidth="1" {...ns} />)}
              {wp.ops.map(({ o, a, b, n }) => {
                const on = isSel('opening', o.id), c = on ? SEL : isHov('opening', o.id) ? '#fff' : INK, hh = w.t / 2;
                if (o.kind === 'window') return <g key={o.id}>{[-hh, 0, hh].map(k => <line key={k} x1={a[0] + n[0] * k} y1={a[1] + n[1] * k} x2={b[0] + n[0] * k} y2={b[1] + n[1] * k} stroke={c} strokeWidth={on ? 2 : 1} {...ns} />)}<polygon points={[[a[0] - n[0] * hh, a[1] - n[1] * hh], [b[0] - n[0] * hh, b[1] - n[1] * hh], [b[0] + n[0] * hh, b[1] + n[1] * hh], [a[0] + n[0] * hh, a[1] + n[1] * hh]].map(p => p.join(',')).join(' ')} fill="transparent" /></g>;
                const hx = a[0] + n[0] * hh, hy = a[1] + n[1] * hh, r = o.w;
                const ex = hx + n[0] * r, ey = hy + n[1] * r, tx = b[0] + n[0] * hh, ty = b[1] + n[1] * hh;
                return <g key={o.id}><line x1={hx} y1={hy} x2={ex} y2={ey} stroke={c} strokeWidth={on ? 2 : 1.2} {...ns} /><path d={`M${ex} ${ey}A${r} ${r} 0 0 ${(wp.dx * n[1] - wp.dy * n[0]) > 0 ? 0 : 1} ${tx} ${ty}`} fill="none" stroke={on ? SEL : MUTE} strokeWidth="1" strokeDasharray="3 3" {...ns} /></g>;
              })}
            </g>
          ))}
          {ghostRoom && <polygon points={ghostRoom.rooms[0].pts.map(p => p.join(',')).join(' ')} fill="rgba(255,255,255,0.05)" stroke={SEL} strokeWidth="2" strokeDasharray="6 4" {...ns} />}
          {ghosts.map((gh, i) => { const sym = itemSymbol(gh); return <g key={i} transform={`translate(${gh.x} ${gh.y}) rotate(${gh.rot || 0})`} opacity="0.7"><path d={sym.d} fill="none" stroke={SEL} strokeWidth="1" strokeDasharray="3 2" {...ns} /></g>; })}
          {draft?.type === 'room' && (() => { const { a, b } = draft; return <rect x={Math.min(a.x, b.x)} y={Math.min(a.y, b.y)} width={Math.abs(b.x - a.x)} height={Math.abs(b.y - a.y)} fill="rgba(255,255,255,0.05)" stroke={SEL} strokeWidth="1" strokeDasharray="5 4" {...ns} />; })()}
          {draft?.type === 'wall' && hover && <line x1={draft.a.x} y1={draft.a.y} x2={hover.x} y2={hover.y} stroke={SEL} strokeWidth={Math.max(2, get().wallT * vp.s)} strokeOpacity="0.55" {...ns} />}
          {[draft?.type === 'measure' ? draft : null, measure].filter(Boolean).map((m, i) => <line key={i} x1={m.a.x} y1={m.a.y} x2={m.b.x} y2={m.b.y} stroke={SEL} strokeWidth="1" strokeDasharray="6 3" {...ns} />)}
        </g>

        {/* screen-space overlay */}
        {dims && wallData.map(({ w, wp }) => {
          if (wp.L < 0.6) return null;
          const off = w.t / 2 + 16 / vp.s;
          const a = wp.at(0, -off), b = wp.at(wp.L, -off);
          const mx = X((a[0] + b[0]) / 2), my = Y((a[1] + b[1]) / 2);
          let ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
          if (ang > 90 || ang < -90) ang += 180;
          if (wp.L * vp.s < 36) return null;
          return <g key={w.id} className="dim">
            <line x1={X(a[0])} y1={Y(a[1])} x2={X(b[0])} y2={Y(b[1])} stroke="#4a4a4a" />
            {[a, b].map((p, i) => <line key={i} x1={X(p[0]) - 4} y1={Y(p[1]) + 4} x2={X(p[0]) + 4} y2={Y(p[1]) - 4} stroke="#8a8a8a" />)}
            <text x={mx} y={my} dy="-4" textAnchor="middle" transform={`rotate(${ang} ${mx} ${my})`}>{fmt(wp.L)}</text>
          </g>;
        })}
        {plan.rooms.map(r => { const [cx, cy] = centroid(r.pts); if (polyArea(r.pts) * vp.s * vp.s < 1800) return null; const xs = r.pts.map(p => p[0]); if (r.name.length * 7.6 > (Math.max(...xs) - Math.min(...xs)) * vp.s - 10) return null; return <g key={r.id} className="rlabel"><text x={X(cx)} y={Y(cy)} textAnchor="middle">{r.name.toUpperCase()}</text><text x={X(cx)} y={Y(cy)} dy="15" textAnchor="middle" className="a">{polyArea(r.pts).toFixed(1).replace('.', ',')} м²</text></g>; })}
        {selWall && [[selWall.x1, selWall.y1], [selWall.x2, selWall.y2]].map(([x, y], i) => <circle key={i} cx={X(x)} cy={Y(y)} r="6" fill="#000" stroke="#fff" strokeWidth="1.5" />)}
        {selRoom && selRoom.pts.map(([x, y], i) => <rect key={i} x={X(x) - 5} y={Y(y) - 5} width="10" height="10" fill="#000" stroke="#fff" strokeWidth="1.5" />)}
        {selItem && (() => { const h = rotHandle(selItem, vp.s); const c = [X(selItem.x), Y(selItem.y)]; return <g><line x1={c[0]} y1={c[1]} x2={X(h[0])} y2={Y(h[1])} stroke="#fff" strokeDasharray="2 3" /><circle cx={X(h[0])} cy={Y(h[1])} r="7" fill="#000" stroke="#fff" strokeWidth="1.5" /><path d={`M${X(h[0]) - 3} ${Y(h[1]) - 1}a3 3 0 1 1 3 4`} stroke="#fff" fill="none" /></g>; })()}
        {hover && tool !== 'select' && tool !== 'pan' && <g>
          {hover.gx != null && <line x1={X(hover.gx)} y1={0} x2={X(hover.gx)} y2={size.h} stroke="#555" strokeDasharray="3 4" />}
          {hover.gy != null && <line x1={0} y1={Y(hover.gy)} x2={size.w} y2={Y(hover.gy)} stroke="#555" strokeDasharray="3 4" />}
          <circle cx={X(hover.x)} cy={Y(hover.y)} r={hover.kind === 'end' ? 7 : 4} fill="none" stroke="#fff" />
          <path d={`M${X(hover.x) - 12} ${Y(hover.y)}h8M${X(hover.x) + 4} ${Y(hover.y)}h8M${X(hover.x)} ${Y(hover.y) - 12}v8M${X(hover.x)} ${Y(hover.y) + 4}v8`} stroke="#fff" />
        </g>}
        {draft?.type === 'wall' && hover && (() => { const L = Math.hypot(hover.x - draft.a.x, hover.y - draft.a.y); const ang = Math.round(Math.atan2(-(hover.y - draft.a.y), hover.x - draft.a.x) * 180 / Math.PI); return <g className="tag"><rect x={X(hover.x) + 14} y={Y(hover.y) + 12} width="108" height="22" rx="11" /><text x={X(hover.x) + 68} y={Y(hover.y) + 27} textAnchor="middle">{fmt(L)} м · {ang}°</text></g>; })()}
        {draft?.type === 'room' && (() => { const { a, b } = draft; const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y); return <g className="tag"><rect x={X(b.x) + 14} y={Y(b.y) + 12} width="150" height="22" rx="11" /><text x={X(b.x) + 89} y={Y(b.y) + 27} textAnchor="middle">{fmt(w)} × {fmt(h)} · {(w * h).toFixed(1).replace('.', ',')} м²</text></g>; })()}
        {[draft?.type === 'measure' ? draft : null, measure].filter(Boolean).slice(0, 1).map((m, i) => { const L = Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y); const mx = X((m.a.x + m.b.x) / 2), my = Y((m.a.y + m.b.y) / 2); return <g key={i} className="tag"><rect x={mx - 44} y={my - 30} width="88" height="22" rx="11" /><text x={mx} y={my - 15} textAnchor="middle">{fmt(L)} м</text></g>; })}
        <ScaleBar s={vp.s} h={size.h} />
      </svg>
      {draft?.type === 'wall' && <button className="st-done pill solid" onClick={() => setDraft(null)}>Завершити стіну</button>}
    </div>
  );
}

function rotHandle(it, s) {
  const a = (it.rot || 0) * Math.PI / 180;
  const r = (it.d ?? CATALOG[it.type]?.d ?? 1) / 2 + 26 / s;
  return [it.x + Math.sin(a) * r, it.y - Math.cos(a) * r];
}

function ScaleBar({ s, h }) {
  const nice = [0.5, 1, 2, 5, 10, 20, 50];
  const m = nice.find(n => n * s >= 60) || 50;
  const px = m * s;
  return (
    <g transform={`translate(16 ${h - 26})`} className="scalebar">
      <path d={`M0 0v6H${px}V0`} stroke="#9a9893" fill="none" />
      <line x1={px / 2} y1="3" x2={px / 2} y2="6" stroke="#9a9893" />
      <text x="0" y="-5">0</text><text x={px} y="-5" textAnchor="end">{String(m).replace('.', ',')} м</text>
    </g>
  );
}
