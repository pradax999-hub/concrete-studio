// Static plan drawing as an SVG string (project drawer, home section, exports).
import { len, dir, wallOpenings, wallJoins, planBounds, polyArea, centroid, itemCorners } from './plan.js';
import { CATALOG } from './catalog.js';

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function wallPolys(plan, w) {
  const L = len(w);
  const [dx, dy] = dir(w);
  const nx = -dy, ny = dx;
  const j = wallJoins(plan, w);
  const ea = j.a ? w.t / 2 : 0, eb = j.b ? w.t / 2 : 0;
  const at = (s, o) => [w.x1 + dx * s + nx * o, w.y1 + dy * s + ny * o];
  const ops = wallOpenings(plan, w);
  const solids = [];
  let cur = -ea;
  for (const o of ops) { solids.push([cur, o.a]); cur = o.b; }
  solids.push([cur, L + eb]);
  const h = w.t / 2;
  return {
    solids: solids.filter(([a, b]) => b - a > 0.001).map(([a, b]) => [at(a, -h), at(b, -h), at(b, h), at(a, h)]),
    ops: ops.map(o => ({ o, a: at(o.a, 0), b: at(o.b, 0), n: [nx, ny], d: [dx, dy], h })),
    at, L, nx, ny, dx, dy,
  };
}

// Item symbol lines in local space (centred, w x d), front at +y.
const circ = (r, rx = r, ry = r, cx = 0, cy = 0) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
export function itemSymbol(it) {
  const def = CATALOG[it.type] || {};
  const w = it.w ?? def.w ?? 1, d = it.d ?? def.d ?? 1;
  const hw = w / 2, hd = d / 2;
  const L = [];
  const R = (x0, y0, x1, y1) => L.push(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`);
  const inner = (m) => R(-hw + m, -hd + m, hw - m, hd - m);
  const lines = (step, vertical = true, a = 0) => { if (vertical) for (let x = -hw + step; x < hw - 0.01; x += step) L.push(`M${x} ${-hd + a}V${hd - a}`); else for (let y = -hd + step; y < hd - 0.01; y += step) L.push(`M${-hw + a} ${y}H${hw - a}`); };
  switch (it.type) {
    case 'sofa': case 'outdoorsofa': R(-hw, -hd, hw, hd); R(-hw, -hd, hw, -hd + 0.22); R(-hw, -hd, -hw + 0.2, hd); R(hw - 0.2, -hd, hw, hd); break;
    case 'sectional': L.push(`M${-hw} ${-hd}H${hw}V${hd}H${hw - 0.95}V${-hd + 0.95}H${-hw}Z`); L.push(`M${-hw} ${-hd + 0.24}H${hw - 0.24}V${hd}`); break;
    case 'armchair': R(-hw, -hd, hw, hd); R(-hw, -hd, hw, -hd + 0.18); break;
    case 'bed': case 'singlebed': R(-hw, -hd, hw, hd); if (w > 1.2) { R(-hw + 0.1, -hd + 0.08, -0.05, -hd + 0.45); R(0.05, -hd + 0.08, hw - 0.1, -hd + 0.45); } else R(-hw + 0.1, -hd + 0.08, hw - 0.1, -hd + 0.45); L.push(`M${-hw} ${-hd + 0.7}H${hw}`); break;
    case 'dining': case 'desk': case 'coffee': case 'island': case 'basin': case 'outdoortable': R(-hw, -hd, hw, hd); inner(0.08); break;
    case 'media': case 'sideboard': case 'dresser': case 'fridge': case 'nightstand': R(-hw, -hd, hw, hd); lines(Math.max(0.3, w / 4)); break;
    case 'chair': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd + 0.06}H${hw}`); break;
    case 'officechair': L.push(circ(hw * 0.8)); L.push(`M${-hw * 0.7} ${-hd + 0.05}H${hw * 0.7}`); break;
    case 'kitchen': R(-hw, -hd, hw, hd); for (let x = -hw + 0.6; x < hw; x += 0.6) L.push(`M${x} ${-hd}V${hd}`); L.push(`M${0.2} ${-0.12}h0.6v0.3h-0.6Z`); break;
    case 'grill': R(-hw, -hd, hw, hd); R(-hw + 0.2, -hd + 0.1, -hw + 0.9, hd - 0.1); lines(0.12, true, 0.1); break;
    case 'wardrobe': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd}L${hw} ${hd}M${hw} ${-hd}L${-hw} ${hd}`); break;
    case 'bath': case 'hottub': R(-hw, -hd, hw, hd); L.push(`M${-hw + 0.12} ${-hd + 0.12}H${hw - 0.12}V${hd - 0.12}H${-hw + 0.12}Z`); break;
    case 'shower': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd}L${hw} ${hd}M${hw} ${-hd}L${-hw} ${hd}`); break;
    case 'wc': R(-hw, -hd, hw, -hd + 0.16); L.push(circ(0, hw * 0.85, hd * 0.55, 0, 0.1)); break;
    case 'stair': case 'steps': { R(-hw, -hd, hw, hd); const n = Math.max(3, Math.round((it.h ?? def.h) / 0.17)); for (let i = 1; i < n; i++) { const y = -hd + (d / n) * i; L.push(`M${-hw} ${y}H${hw}`); } L.push(`M0 ${hd - 0.1}V${-hd + 0.2}M-0.12 ${-hd + 0.35}L0 ${-hd + 0.2}L0.12 ${-hd + 0.35}`); break; }
    case 'column': case 'side': case 'roundtable': case 'stool': case 'bollard': L.push(circ(hw, hw, hd)); break;
    case 'firepit': L.push(circ(hw, hw, hd)); L.push(circ(hw * 0.6, hw * 0.6, hd * 0.6)); break;
    case 'plant': case 'tree': case 'multitree': case 'maple': case 'shrub': L.push(circ(hw, hw, hd)); L.push(circ(hw * 0.5, hw * 0.5, hd * 0.5)); L.push(`M${-hw * 0.2} 0H${hw * 0.2}M0 ${-hd * 0.2}V${hd * 0.2}`); break;
    case 'cypress': L.push(circ(hw, hw, hd)); L.push(`M${-hw} 0H${hw}M0 ${-hd}V${hd}`); break;
    case 'palm': for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; L.push(`M0 0L${Math.cos(a) * hw} ${Math.sin(a) * hd}`); } L.push(circ(0.18)); break;
    case 'grasses': for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; L.push(`M0 0L${Math.cos(a) * hw * 0.9} ${Math.sin(a) * hd * 0.9}`); } break;
    case 'lamp': L.push(`${circ(hw, hw, hd)} M${-hw} 0H${hw}M0 ${-hd}V${hd}`); break;
    case 'pendant': L.push(circ(hw, hw, hd)); L.push(`M${-hw * 0.7} ${-hd * 0.7}L${hw * 0.7} ${hd * 0.7}M${hw * 0.7} ${-hd * 0.7}L${-hw * 0.7} ${hd * 0.7}`); break;
    case 'parasol': for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2; L.push(`M0 0L${Math.cos(a) * hw} ${Math.sin(a) * hd}L${Math.cos(b) * hw} ${Math.sin(b) * hd}`); } break;
    case 'rug': R(-hw, -hd, hw, hd); inner(0.12); break;
    case 'pool': R(-hw, -hd, hw, hd); inner(0.25); break;
    case 'pond': L.push(circ(hw, hw, hd)); L.push(circ(hw * 0.8, hw * 0.8, hd * 0.8)); break;
    case 'shelf': R(-hw, -hd, hw, hd); for (let x = -hw + 0.4; x < hw; x += 0.4) L.push(`M${x} ${-hd}V${hd}`); break;
    case 'fireplace': R(-hw, -hd, hw, hd); R(-hw + 0.2, -hd + 0.05, hw - 0.2, hd - 0.1); L.push(`M-0.2 0.05Q0 -0.15 0.2 0.05`); break;
    case 'artwork': R(-hw, -hd, hw, hd); break;
    case 'upper': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd}L${hw} ${hd}`); L.push(`M${-hw} ${hd}L${hw} ${-hd}`); break;
    case 'hood': R(-hw, -hd, hw, hd); L.push(circ(Math.min(hw, hd) * 0.6)); break;
    case 'washer': R(-hw, -hd, hw, hd); L.push(circ(Math.min(hw, hd) * 0.65)); break;
    case 'mirror': R(-hw, -hd, hw, hd); break;
    case 'car': { R(-hw, -hd, hw, hd); R(-hw * 0.6, -hd + 0.15, hw * 0.3, hd - 0.15); L.push(`M${hw * 0.3} ${-hd + 0.15}L${hw * 0.55} ${-hd + 0.25}V${hd - 0.25}L${hw * 0.3} ${hd - 0.15}`); break; }
    case 'carport': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd}L${hw} ${hd}M${hw} ${-hd}L${-hw} ${hd}`); break;
    case 'pergola': R(-hw, -hd, hw, hd); lines(0.32); break;
    case 'fence': R(-hw, -hd, hw, hd); lines(0.3); break;
    case 'gate': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${hd}A${w} ${w} 0 0 0 ${hw} ${hd - w}`); break;
    case 'gardenwall': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd}L${hw} ${hd}`); break;
    case 'lounger': R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd + 0.65}H${hw}`); break;
    case 'bench': R(-hw, -hd, hw, hd); lines(0.15, false); break;
    case 'streetlamp': L.push(circ(0.08, 0.08, 0.08, -hw + 0.1, 0)); L.push(`M${-hw + 0.1} 0H${hw}`); L.push(circ(0.12, 0.2, 0.08, hw - 0.2, 0)); break;
    case 'mailbox': R(-hw, -hd, hw, hd); L.push(`M${-hw * 0.6} ${hd - 0.06}H${hw * 0.6}`); break;
    case 'hedge': R(-hw, -hd, hw, hd); for (let x = -hw + 0.3; x < hw; x += 0.4) L.push(circ(0.18, 0.18, Math.min(0.18, hd * 0.8), x, 0)); break;
    case 'flowerbed': case 'planter': R(-hw, -hd, hw, hd); inner(0.08); for (let x = -hw + 0.3; x < hw - 0.1; x += 0.4) L.push(circ(0.1, 0.1, 0.1, x, 0)); break;
    case 'boulder': L.push(`M${-hw} ${hd * 0.2}L${-hw * 0.5} ${-hd}L${hw * 0.6} ${-hd * 0.8}L${hw} ${hd * 0.1}L${hw * 0.3} ${hd}L${-hw * 0.6} ${hd * 0.8}Z`); break;
    case 'stones': L.push(circ(0, w * 0.2, w * 0.15, -hw * 0.45, 0)); L.push(circ(0, w * 0.13, w * 0.1, hw * 0.5, -hd * 0.3)); L.push(circ(0, w * 0.08, w * 0.07, hw * 0.35, hd * 0.45)); break;
    case 'lawn': R(-hw, -hd, hw, hd); for (let x = -hw + 0.5; x < hw; x += 1) for (let y = -hd + 0.5; y < hd; y += 1) L.push(`M${x - 0.08} ${y + 0.06}L${x} ${y - 0.06}L${x + 0.08} ${y + 0.06}`); break;
    case 'paving': R(-hw, -hd, hw, hd); lines(0.6); lines(0.6, false); break;
    case 'deck': R(-hw, -hd, hw, hd); lines(0.3, false); break;
    case 'gravelbed': R(-hw, -hd, hw, hd); for (let x = -hw + 0.3; x < hw; x += 0.45) for (let y = -hd + 0.3; y < hd; y += 0.45) L.push(`M${x} ${y}h0.03`); break;
    case 'path': { const n = Math.max(1, Math.floor(d / 0.72)); for (let i = 0; i < n; i++) { const y = -hd + 0.36 + i * (d / n); const ww = w * (i % 2 ? 0.82 : 0.95); const ox = (i % 2 ? 0.06 : -0.04) * w; R(ox - ww / 2, y - 0.23, ox + ww / 2, y + 0.23); } break; }
    default: R(-hw, -hd, hw, hd); L.push(`M${-hw} ${-hd}L${hw} ${hd}`);
  }
  return { d: L.join(''), w, d2: d };
}

export const SURFACE_FILL = { lawn: '#17201a', paving: '#1c1c1b', deck: '#221d17', gravelbed: '#1a1a19', pond: 'none', pool: '#0f1b20', path: 'none' };

export function planSVG(plan, { W = 800, H = 600, pad = 40, dims = true, labels = true, bg = 'none', ink = '#e9e6df', mute = '#777777', fill = '#141414' } = {}) {
  const b = planBounds(plan);
  const bw = b.x1 - b.x0 || 1, bh = b.y1 - b.y0 || 1;
  const s = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
  const ox = (W - bw * s) / 2 - b.x0 * s, oy = (H - bh * s) / 2 - b.y0 * s;
  const X = (x) => (x * s + ox).toFixed(1), Y = (y) => (y * s + oy).toFixed(1);
  const P = (pts) => pts.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Manrope, Arial, sans-serif">`];
  if (bg !== 'none') out.push(`<rect width="${W}" height="${H}" fill="${bg}"/>`);
  for (const r of plan.rooms) out.push(`<polygon points="${P(r.pts)}" fill="${fill}" stroke="${mute}" stroke-width="0.5" stroke-dasharray="2 3"/>`);
  const ordered = [...plan.items].sort((a, b) => (CATALOG[b.type]?.layer === 'surface') - (CATALOG[a.type]?.layer === 'surface'));
  for (const it of ordered) {
    const sym = itemSymbol(it);
    const f = SURFACE_FILL[it.type];
    out.push(`<g transform="translate(${X(it.x)} ${Y(it.y)}) rotate(${it.rot || 0}) scale(${s.toFixed(3)})">${f && f !== 'none' ? `<rect x="${-sym.w / 2}" y="${-sym.d2 / 2}" width="${sym.w}" height="${sym.d2}" fill="${f}"/>` : ''}<path d="${sym.d}" fill="none" stroke="${mute}" stroke-width="${(1 / s).toFixed(4)}"/></g>`);
  }
  for (const w of plan.walls) {
    const wp = wallPolys(plan, w);
    for (const poly of wp.solids) out.push(`<polygon points="${P(poly)}" fill="${ink}"/>`);
    for (const { o, a, b: bb, n, d } of wp.ops) {
      const hh = w.t / 2;
      if (o.kind === 'window') {
        for (const k of [-hh, 0, hh]) out.push(`<line x1="${X(a[0] + n[0] * k)}" y1="${Y(a[1] + n[1] * k)}" x2="${X(bb[0] + n[0] * k)}" y2="${Y(bb[1] + n[1] * k)}" stroke="${ink}" stroke-width="0.8"/>`);
      } else {
        const r = o.w;
        const hx = a[0] + n[0] * hh, hy = a[1] + n[1] * hh;
        const ex = hx + n[0] * r, ey = hy + n[1] * r;
        const tx = bb[0] + n[0] * hh, ty = bb[1] + n[1] * hh;
        out.push(`<line x1="${X(hx)}" y1="${Y(hy)}" x2="${X(ex)}" y2="${Y(ey)}" stroke="${ink}" stroke-width="1"/>`);
        const sweep = (d[0] * n[1] - d[1] * n[0]) > 0 ? 0 : 1;
        out.push(`<path d="M${X(ex)} ${Y(ey)}A${(r * s).toFixed(1)} ${(r * s).toFixed(1)} 0 0 ${sweep} ${X(tx)} ${Y(ty)}" fill="none" stroke="${mute}" stroke-width="0.6" stroke-dasharray="3 3"/>`);
      }
    }
    if (dims && len(w) > 1.2) {
      const off = w.t / 2 + 0.55;
      const a = wp.at(0, -off), bb = wp.at(wp.L, -off);
      const mx = (a[0] + bb[0]) / 2, my = (a[1] + bb[1]) / 2;
      let ang = Math.atan2(bb[1] - a[1], bb[0] - a[0]) * 180 / Math.PI;
      if (ang > 90 || ang < -90) ang += 180;
      out.push(`<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(bb[0])}" y2="${Y(bb[1])}" stroke="${mute}" stroke-width="0.5"/>`);
      for (const p of [a, bb]) out.push(`<line x1="${X(p[0] - (wp.dx - wp.nx) * 0.12)}" y1="${Y(p[1] - (wp.dy - wp.ny) * 0.12)}" x2="${X(p[0] + (wp.dx - wp.nx) * 0.12)}" y2="${Y(p[1] + (wp.dy - wp.ny) * 0.12)}" stroke="${mute}" stroke-width="0.8"/>`);
      out.push(`<text x="${X(mx)}" y="${Y(my)}" dy="-4" text-anchor="middle" font-size="10" fill="${mute}" transform="rotate(${ang.toFixed(1)} ${X(mx)} ${Y(my)})">${len(w).toFixed(2).replace('.', ',')}</text>`);
    }
  }
  if (labels) for (const r of plan.rooms) {
    const [cx, cy] = centroid(r.pts);
    out.push(`<text x="${X(cx)}" y="${Y(cy)}" text-anchor="middle" font-size="11" letter-spacing="0.6" fill="${ink}">${esc(r.name.toUpperCase())}</text>`);
    out.push(`<text x="${X(cx)}" y="${Y(cy)}" dy="14" text-anchor="middle" font-size="10" fill="${mute}">${polyArea(r.pts).toFixed(1).replace('.', ',')} м²</text>`);
  }
  out.push('</svg>');
  return out.join('');
}
