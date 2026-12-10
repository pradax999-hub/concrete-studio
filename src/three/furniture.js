// Parametric furniture and objects. Each builder fills a group whose footprint
// is centred on the origin, base at y = 0, front facing +z.
import * as THREE from 'three';
import { makeKit } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { CATALOG } from '../studio/catalog.js';
export { CATALOG };

const B = {
  sofa(k, { w, d, h, mat }) {
    k.box('black', w - 0.1, 0.08, d - 0.1, 0, 0, 0);
    k.box(mat, w, 0.3, d, 0, 0.08, 0);
    k.box(mat, w, h - 0.08, 0.24, 0, 0.08, -d / 2 + 0.12);
    k.box(mat, 0.22, 0.52, d, -w / 2 + 0.11, 0.08, 0);
    k.box(mat, 0.22, 0.52, d, w / 2 - 0.11, 0.08, 0);
    const n = Math.max(1, Math.round((w - 0.44) / 0.9));
    const cw = (w - 0.44) / n;
    for (let i = 0; i < n; i++) k.box(mat, cw - 0.03, 0.14, d - 0.3, -w / 2 + 0.22 + cw * (i + 0.5), 0.38, 0.1);
  },
  armchair(k, { w, d, h, mat }) {
    k.box('steel', w * 0.9, 0.06, d * 0.9, 0, 0.12, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('steel', 0.03, 0.12, 0.03, sx * w * 0.4, 0, sz * d * 0.4);
    k.box(mat, w, 0.22, d, 0, 0.18, 0);
    k.box(mat, w, h - 0.18, 0.2, 0, 0.18, -d / 2 + 0.1);
  },
  coffee(k, { w, d, h, mat }) {
    k.box(mat, w * 0.55, h - 0.06, d * 0.6, 0, 0, 0);
    k.box(mat, w, 0.06, d, 0, h - 0.06, 0);
  },
  rug(k, { w, d, h, mat }) { k.box(mat, w, Math.max(0.015, h), d, 0, 0, 0).castShadow = false; },
  lamp(k, { h, mat }) {
    k.cyl(mat, 0.16, 0.18, 0.03, 0, 0, 0);
    k.cyl(mat, 0.012, 0.012, h - 0.3, 0, 0.03, 0, 8);
    k.cyl('lamp', 0.12, 0.2, 0.3, 0, h - 0.3, 0, 20);
  },
  shelf(k, { w, d, h, mat }) {
    for (const sx of [-1, 1]) k.box(mat, 0.04, h, d, sx * (w / 2 - 0.02), 0, 0);
    for (let i = 0; i < 5; i++) k.box(mat, w, 0.035, d, 0, i * (h - 0.035) / 4, 0);
    const r = rnd(3);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (r() > 0.45) k.box(r() > 0.5 ? 'white' : 'black', 0.05 + r() * 0.1, 0.24 + r() * 0.08, d * 0.7, -w / 2 + 0.2 + j * (w - 0.4) / 4 + r() * 0.1, 0.035 + i * (h - 0.035) / 4, 0);
  },
  dining(k, { w, d, h, mat }) {
    k.box(mat, w, 0.05, d, 0, h - 0.05, 0);
    for (const sx of [-1, 1]) k.box('steel', 0.06, h - 0.05, d * 0.7, sx * (w / 2 - 0.25), 0, 0);
  },
  chair(k, { w, d, h, mat }) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('steel', 0.025, 0.45, 0.025, sx * (w / 2 - 0.03), 0, sz * (d / 2 - 0.03));
    k.box(mat, w, 0.03, d, 0, 0.45, 0);
    k.box(mat, w, h - 0.48, 0.025, 0, 0.48, -d / 2 + 0.02);
  },
  kitchen(k, { w, d, h, mat }) {
    k.box('black', w, 0.1, d - 0.06, 0, 0, 0.03);
    k.box('oak', w, h - 0.14, d - 0.02, 0, 0.1, 0);
    k.box(mat, w, 0.04, d, 0, h - 0.04, 0);
    k.box('steel', 0.6, 0.02, 0.4, w * 0.2, h, 0);
    k.box(mat, w, 0.75, 0.35, 0, h + 0.55, -d / 2 + 0.17);
  },
  island(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    k.box('black', w - 0.2, 0.1, d - 0.25, 0, 0, 0.05);
  },
  bed(k, { w, d, h, mat }) {
    k.box('oak', w + 0.1, 0.25, d + 0.05, 0, 0, 0);
    k.box(mat, w, h - 0.25, d - 0.1, 0, 0.25, 0.05);
    k.box('oak', w + 0.1, 0.9, 0.08, 0, 0, -d / 2 - 0.02);
    for (const sx of [-1, 1]) k.box('white', w * 0.4, 0.12, 0.4, sx * w * 0.23, h, -d / 2 + 0.3);
    k.box('fabric', w + 0.04, 0.06, d * 0.45, 0, h - 0.04, d * 0.22);
  },
  wardrobe(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    const n = Math.max(2, Math.round(w / 0.6));
    for (let i = 1; i < n; i++) k.box('black', 0.01, h - 0.1, 0.005, -w / 2 + (w / n) * i, 0.05, d / 2 + 0.002);
  },
  desk(k, { w, d, h, mat }) {
    k.box(mat, w, 0.04, d, 0, h - 0.04, 0);
    for (const sx of [-1, 1]) k.box('steel', 0.04, h - 0.04, d - 0.1, sx * (w / 2 - 0.05), 0, 0);
  },
  bath(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    k.box('water', w - 0.2, 0.01, d - 0.2, 0, h - 0.06, 0);
  },
  basin(k, { w, d, h, mat }) {
    k.box(mat, w, 0.12, d, 0, h - 0.12, 0);
    k.box('white', 0.45, 0.14, 0.34, 0, h, 0);
    k.box('steel', 0.03, 0.3, 0.03, 0, h, -d / 2 + 0.06);
  },
  stair(k, { w, d, h, mat }) {
    const n = Math.max(3, Math.round(h / 0.18));
    const rise = h / n, run = d / n;
    for (let i = 0; i < n; i++) k.box(mat, w, 0.06, run * 0.98, 0, (i + 1) * rise - 0.06, d / 2 - run * (i + 0.5));
    k.box('steel', 0.04, h, d, -w / 2 + 0.02, 0, 0).visible = false;
  },
  column(k, { w, d, h, mat }) {
    if (Math.abs(w - d) < 0.01) k.cyl(mat, w / 2, w / 2, h, 0, 0, 0, 32);
    else k.box(mat, w, h, d, 0, 0, 0);
  },
  plant(k, { w, h, mat }) {
    k.cyl(mat, w * 0.38, w * 0.32, 0.45, 0, 0, 0, 20);
    k.tree(0, 0, h / 1.4 * 0.6, 'shrub', 4, { y: 0.4 });
  },
  tree(k, { h }) { k.tree(0, 0, h / 6, 'round', 7); },
  pool(k, { w, d, mat }) {
    k.box('concreteSmooth', w + 0.4, 0.12, d + 0.4, 0, -0.02, 0);
    k.box(mat, w, 0.02, d, 0, 0.09, 0);
  },
  monolith(k, { w, d, h, mat }) {
    k.box('concreteDark', w * 1.3, 0.12, d * 1.3, 0, 0, 0);
    k.box(mat, w, h - 0.12, d * 0.7, 0, 0.12, 0);
  },

  // interior additions ------------------------------------------------------
  sectional(k, { w, d, h, mat }) {
    const t = 0.95;
    k.box('black', w - 0.1, 0.08, t - 0.1, 0, 0, -d / 2 + t / 2);
    k.box(mat, w, 0.3, t, 0, 0.08, -d / 2 + t / 2);
    k.box(mat, w, h - 0.08, 0.24, 0, 0.08, -d / 2 + 0.12);
    k.box('black', t - 0.1, 0.08, d - t, w / 2 - t / 2, 0, t / 2);
    k.box(mat, t, 0.3, d - t, w / 2 - t / 2, 0.08, t / 2);
    k.box(mat, 0.22, 0.52, t, -w / 2 + 0.11, 0.08, -d / 2 + t / 2);
    k.box(mat, 0.24, h - 0.08, d - 0.24, w / 2 - 0.12, 0.08, 0.12);
    const n = Math.max(1, Math.round((w - t - 0.22) / 0.9)), cw = (w - t - 0.22) / n;
    for (let i = 0; i < n; i++) k.box(mat, cw - 0.03, 0.14, t - 0.3, -w / 2 + 0.22 + cw * (i + 0.5), 0.38, -d / 2 + t / 2 + 0.1);
    k.box(mat, t - 0.3, 0.14, d - t - 0.05, w / 2 - t / 2 - 0.12, 0.38, t / 2);
  },
  side(k, { w, h, mat }) {
    k.cyl(mat, w / 2, w / 2, 0.04, 0, h - 0.04, 0, 32);
    k.cyl('steel', 0.018, 0.018, h - 0.04, 0, 0, 0, 8);
    k.cyl('steel', w * 0.32, w * 0.32, 0.02, 0, 0, 0, 24);
  },
  media(k, { w, d, h, mat }) {
    k.box('black', w - 0.1, 0.08, d - 0.1, 0, 0, 0);
    k.box(mat, w, h - 0.08, d, 0, 0.08, 0);
    for (let i = 1; i < 3; i++) k.box('black', 0.008, h - 0.14, 0.004, -w / 2 + (w / 3) * i, 0.11, d / 2 + 0.002);
    k.box('black', w * 0.62, w * 0.62 * 0.56, 0.04, 0, h + 0.45, -d / 2 + 0.06);
  },
  fireplace(k, { w, d, h, mat }) {
    k.box(mat, w, 0.3, d, 0, 0, 0);
    k.box(mat, 0.2, h - 0.65, d, -w / 2 + 0.1, 0.3, 0);
    k.box(mat, 0.2, h - 0.65, d, w / 2 - 0.1, 0.3, 0);
    k.box(mat, w, 0.35, d, 0, h - 0.35, 0);
    k.box('black', w - 0.4, h - 0.65, 0.04, 0, 0.3, -d / 2 + 0.04);
    k.box('lamp', w - 0.7, 0.1, d * 0.45, 0, 0.3, 0);
  },
  pendant(k, { w, h, mat }) {
    k.cyl(mat, 0.004, 0.004, 0.9, 0, h - 0.9, 0, 4);
    k.cyl(mat, w * 0.12, w / 2, 0.22, 0, h - 1.12, 0, 28);
    k.cyl('lamp', w / 2 - 0.02, w / 2 - 0.02, 0.01, 0, h - 1.13, 0, 28);
  },
  artwork(k, { w, d, h, mat }) {
    k.box('black', w, h, d, 0, 1.0, 0);
    k.box(mat, w - 0.08, h - 0.08, d * 0.5, 0, 1.04, d * 0.4);
  },
  roundtable(k, { w, h, mat }) {
    k.cyl(mat, w / 2, w / 2, 0.04, 0, h - 0.04, 0, 48);
    k.cyl('steel', 0.05, 0.05, h - 0.04, 0, 0, 0, 12);
    k.cyl('steel', 0.3, 0.32, 0.03, 0, 0, 0, 28);
  },
  stool(k, { w, h, mat }) {
    k.cyl(mat, w / 2, w / 2, 0.05, 0, h - 0.05, 0, 24);
    k.cyl('steel', 0.022, 0.022, h - 0.05, 0, 0, 0, 8);
    k.cyl('steel', w * 0.42, w * 0.42, 0.02, 0, 0, 0, 24);
    k.cyl('steel', w * 0.36, w * 0.36, 0.015, 0, 0.28, 0, 24);
  },
  sideboard(k, { w, d, h, mat }) {
    k.box(mat, w, h - 0.16, d, 0, 0.16, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('steel', 0.03, 0.16, 0.03, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.06));
    for (let i = 1; i < 4; i++) k.box('black', 0.006, h - 0.22, 0.004, -w / 2 + (w / 4) * i, 0.19, d / 2 + 0.002);
  },
  fridge(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    k.box('black', w - 0.02, 0.006, 0.004, 0, h * 0.4, d / 2 + 0.002);
    k.box('steel', 0.02, 0.6, 0.03, w / 2 - 0.08, h * 0.45, d / 2 + 0.015);
  },
  singlebed(k, spec) { B.bed(k, spec); },
  upper(k, { w, d, h, mat }) {
    const y0 = 1.45;
    k.box(mat, w, h, d, 0, y0, 0);
    const n = Math.max(1, Math.round(w / 0.6));
    for (let i = 1; i < n; i++) k.box('black', 0.006, h - 0.04, 0.004, -w / 2 + (w / n) * i, y0 + 0.02, d / 2 + 0.002);
    k.box('lamp', w - 0.1, 0.01, 0.04, 0, y0 - 0.012, d / 2 - 0.06);
  },
  hood(k, { w, d, h, mat }) {
    const y0 = 2.7 - h;
    k.box(mat, w, 0.14, d, 0, y0, 0);
    k.box(mat, w * 0.32, h - 0.14, d * 0.6, 0, y0 + 0.14, -d * 0.2);
  },
  washer(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    const g = new THREE.CylinderGeometry(w * 0.3, w * 0.3, 0.04, 32);
    g.rotateX(Math.PI / 2);
    g.translate(0, h * 0.45, d / 2);
    k.mesh(g, k.M.glass);
    k.box('black', w - 0.06, 0.1, 0.01, 0, h - 0.13, d / 2 + 0.005);
  },
  mirror(k, { w, d, h, mat }) {
    const y0 = 1.0;
    k.box(mat, w, h, d, 0, y0, 0);
    k.box('glass', w - 0.05, h - 0.05, 0.01, 0, y0 + 0.025, d / 2 + 0.005);
  },
  nightstand(k, { w, d, h, mat }) {
    k.box(mat, w, h - 0.14, d, 0, 0.14, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('steel', 0.02, 0.14, 0.02, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04));
    k.cyl('lamp', 0.07, 0.1, 0.2, 0.08, h, -0.04, 16);
  },
  dresser(k, { w, d, h, mat }) {
    k.box(mat, w, h - 0.1, d, 0, 0.1, 0);
    k.box('black', w - 0.1, 0.1, d - 0.1, 0, 0, 0);
    for (let i = 1; i < 3; i++) k.box('black', w - 0.04, 0.006, 0.004, 0, 0.1 + ((h - 0.1) / 3) * i, d / 2 + 0.002);
  },
  officechair(k, { w, d, h, mat }) {
    for (let i = 0; i < 5; i++) k.box('steel', 0.04, 0.03, w * 0.48, 0, 0.03, 0, { ry: (i / 5) * Math.PI * 2 }).geometry.translate(0, 0, w * 0.2);
    k.cyl('steel', 0.025, 0.025, 0.38, 0, 0.06, 0, 8);
    k.box(mat, w * 0.8, 0.09, d * 0.78, 0, 0.44, 0.02);
    k.box(mat, w * 0.74, h - 0.6, 0.06, 0, 0.58, -d * 0.36);
  },
  shower(k, { w, d, h, mat }) {
    k.box(mat, w, 0.05, d, 0, 0, 0);
    k.box('glass', w, h - 0.05, 0.015, 0, 0.05, d / 2 - 0.01);
    k.box('glass', 0.015, h - 0.05, d, w / 2 - 0.01, 0.05, 0);
    k.box('steel', 0.03, 0.03, 0.35, 0, h - 0.12, -d / 2 + 0.17);
    k.cyl('steel', 0.13, 0.13, 0.015, 0, h - 0.14, -d / 2 + 0.33, 24);
  },
  wc(k, { w, d, h, mat }) {
    const g = new THREE.CylinderGeometry(w / 2, w * 0.36, 0.4, 28);
    g.scale(1, 1, (d * 0.72) / w);
    g.translate(0, 0.2, d * 0.1);
    k.mesh(g, k.M[mat]);
    const seat = new THREE.CylinderGeometry(w / 2 + 0.01, w / 2 + 0.01, 0.04, 28);
    seat.scale(1, 1, (d * 0.74) / w);
    seat.translate(0, 0.42, d * 0.1);
    k.mesh(seat, k.M[mat]);
    k.box(mat, w, h - 0.4, 0.16, 0, 0.4, -d / 2 + 0.08);
  },

  // exterior ---------------------------------------------------------------------
  car(k, { w, d, h, mat }) {
    const L = w, W = d;
    // side profile extruded across the width
    const prof = (pts, depth, m, inset = 0) => {
      const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 8 });
      g.translate(0, 0, -depth / 2 + inset);
      g.computeVertexNormals();
      return k.mesh(g, m);
    };
    const body = [[-L / 2, 0.24], [-L / 2, 0.72], [-L / 2 + 0.3, 0.8], [-L * 0.27, 0.84], [-L * 0.16, h - 0.04], [L * 0.1, h - 0.04], [L * 0.25, 0.88], [L / 2 - 0.12, 0.76], [L / 2, 0.62], [L / 2, 0.26], [L * 0.43, 0.2], [L * 0.24, 0.2], [L * 0.21, 0.36], [L * 0.07, 0.4], [L * 0.04, 0.2], [-L * 0.2, 0.2], [-L * 0.23, 0.36], [-L * 0.37, 0.38], [-L * 0.4, 0.2]];
    prof(body, W - 0.08, k.M[mat]);
    const win = [[-L * 0.255, 0.86], [-L * 0.155, h - 0.09], [L * 0.09, h - 0.09], [L * 0.235, 0.9]];
    prof(win, W - 0.02, k.M.glass);
    for (const sz of [-1, 1]) { k.box('lamp', 0.04, 0.06, 0.34, L / 2 + 0.03, 0.6, sz * W * 0.3); k.box('black', 0.04, 0.05, 0.38, -L / 2 - 0.03, 0.66, sz * W * 0.3); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const g = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 28);
      g.rotateX(Math.PI / 2);
      g.translate(sx > 0 ? L * 0.315 : -L * 0.305, 0.33, sz * (W / 2 - 0.13));
      k.mesh(g, k.M.black);
      const hub = new THREE.CylinderGeometry(0.2, 0.2, 0.25, 18);
      hub.rotateX(Math.PI / 2); hub.translate(sx > 0 ? L * 0.315 : -L * 0.305, 0.33, sz * (W / 2 - 0.13));
      k.mesh(hub, k.M.steel);
    }
  },
  carport(k, { w, d, h, mat }) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('steel', 0.12, h - 0.25, 0.12, sx * (w / 2 - 0.3), 0, sz * (d / 2 - 0.2));
    k.box(mat, w, 0.25, d, 0, h - 0.25, 0);
  },
  gate(k, { w, d, h, mat }) {
    k.box('concreteDark', 0.35, h + 0.15, d, -w / 2 - 0.175, 0, 0);
    k.box('concreteDark', 0.35, h + 0.15, d, w / 2 + 0.175, 0, 0);
    k.box(mat, w - 0.04, 0.05, 0.05, 0, 0.1, 0);
    k.box(mat, w - 0.04, 0.05, 0.05, 0, h - 0.05, 0);
    for (let x = -w / 2 + 0.08; x < w / 2 - 0.04; x += 0.11) k.box(mat, 0.05, h - 0.2, 0.04, x, 0.12, 0);
  },
  mailbox(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    k.box('black', w * 0.7, 0.03, 0.01, 0, h - 0.2, d / 2 + 0.003);
  },
  bollard(k, { w, h, mat }) {
    k.cyl(mat, w / 2, w / 2, h - 0.08, 0, 0, 0, 16);
    k.cyl('lamp', w / 2 * 0.92, w / 2 * 0.92, 0.06, 0, h - 0.08, 0, 16);
    k.cyl(mat, w / 2, w / 2, 0.02, 0, h - 0.02, 0, 16);
  },
  streetlamp(k, { w, h, mat }) {
    k.cyl(mat, 0.045, 0.06, h, -w / 2 + 0.1, 0, 0, 10);
    k.box(mat, w - 0.1, 0.06, 0.1, 0.05, h - 0.06, 0);
    k.box('lamp', w * 0.45, 0.025, 0.08, w / 2 - w * 0.25, h - 0.085, 0);
  },
  fence(k, { w, d, h, mat }) {
    for (let x = -w / 2; x <= w / 2 + 0.001; x += 1.5) k.box('steel', 0.05, h, 0.05, Math.min(w / 2 - 0.025, Math.max(-w / 2 + 0.025, x)), 0, -d / 2 + 0.03);
    for (let x = -w / 2 + 0.04; x < w / 2; x += 0.12) k.box(mat, 0.07, h - 0.05, d * 0.6, x, 0.05, d * 0.15);
  },
  gardenwall(k, { w, d, h, mat }) {
    k.box(mat, w, h - 0.05, d, 0, 0, 0);
    k.box('concreteSmooth', w + 0.04, 0.05, d + 0.06, 0, h - 0.05, 0);
  },
  steps(k, { w, d, h, mat }) {
    const n = Math.max(1, Math.round(h / 0.15)), rise = h / n, run = d / n;
    for (let i = 0; i < n; i++) k.box(mat, w, rise * (i + 1), run, 0, 0, d / 2 - run * (i + 0.5));
  },
  pergola(k, { w, d, h, mat }) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(mat, 0.14, h - 0.2, 0.14, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1));
    for (const sz of [-1, 1]) k.box(mat, w, 0.22, 0.1, 0, h - 0.22, sz * (d / 2 - 0.1));
    for (let x = -w / 2 + 0.15; x <= w / 2 - 0.1; x += 0.32) k.box(mat, 0.05, 0.14, d + 0.2, x, h - 0.08, 0);
  },
  outdoorsofa(k, { w, d, h, mat }) {
    k.box('hinoki', w, 0.08, d, 0, 0.12, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('hinoki', 0.06, 0.12, 0.06, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06));
    k.box('hinoki', 0.08, 0.45, d, -w / 2 + 0.04, 0.2, 0);
    k.box('hinoki', 0.08, 0.45, d, w / 2 - 0.04, 0.2, 0);
    k.box(mat, w - 0.16, 0.16, d - 0.1, 0, 0.2, 0.04);
    k.box(mat, w - 0.16, h - 0.3, 0.18, 0, 0.3, -d / 2 + 0.1);
  },
  lounger(k, { w, d, h, mat }) {
    k.box('hinoki', w, 0.05, d, 0, 0.26, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('hinoki', 0.05, 0.26, 0.05, sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.08));
    k.box(mat, w - 0.06, 0.06, d * 0.66, 0, 0.31, d * 0.16);
    const g = new THREE.Group();
    g.position.set(0, 0.31, -d / 2 + d * 0.34);
    g.rotation.x = 0.85;
    k.root.add(g);
    k.box(mat, w - 0.06, 0.06, 0.72, 0, 0, -0.36, { parent: g });
  },
  parasol(k, { w, h, mat }) {
    k.box('concreteDark', 0.5, 0.1, 0.5, 0, 0, 0);
    k.cyl('steel', 0.022, 0.022, h - 0.1, 0, 0.1, 0, 8);
    const g = new THREE.ConeGeometry(w / 2, 0.42, 8);
    g.translate(0, h - 0.2, 0);
    k.mesh(g, k.M[mat]);
  },
  outdoortable(k, { w, d, h, mat }) {
    k.box(mat, w, 0.05, d, 0, h - 0.05, 0);
    for (const sx of [-1, 1]) k.box('concreteDark', 0.12, h - 0.05, d * 0.7, sx * (w / 2 - 0.3), 0, 0);
  },
  grill(k, { w, d, h, mat }) {
    k.box(mat, w, h - 0.05, d, 0, 0, 0);
    k.box('steel', w + 0.02, 0.05, d + 0.02, 0, h - 0.05, 0);
    k.box('black', 0.7, 0.04, d * 0.65, -w / 2 + 0.55, h, 0);
    k.box('black', 0.75, 0.32, 0.05, -w / 2 + 0.55, h, -d / 2 + 0.1);
    k.box('black', w - 0.1, 0.01, 0.004, 0, h * 0.5, d / 2 + 0.002);
  },
  firepit(k, { w, h, mat }) {
    k.cyl(mat, w / 2, w / 2 * 0.92, h, 0, 0, 0, 36);
    k.cyl('black', w / 2 - 0.08, w / 2 - 0.08, 0.01, 0, h, 0, 32);
    k.cyl('lamp', 0.22, 0.04, 0.32, 0, h - 0.02, 0, 10);
  },
  hottub(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    k.box('water', w - 0.3, 0.02, d - 0.3, 0, h - 0.1, 0);
  },
  bench(k, { w, d, h, mat }) {
    k.box(mat, w, 0.06, d, 0, h - 0.06, 0);
    for (const sx of [-1, 1]) k.box('concrete', 0.14, h - 0.06, d * 0.9, sx * (w / 2 - 0.25), 0, 0);
  },

  // landscape --------------------------------------------------------------------
  multitree(k, { h }) { k.tree(0, 0, h / 5.4, 'multi', 11); },
  maple(k, { h }) { k.tree(0, 0, h / 3.6, 'maple', 13); },
  cypress(k, { h }) { k.tree(0, 0, h / 7.8, 'cypress', 17); },
  palm(k, { w, h }) {
    const r = rnd(5);
    let x = 0, z = 0;
    const seg = 8, sh = h / seg;
    for (let i = 0; i < seg; i++) {
      const nx = x + 0.05 * (i / seg) * 2, nz = z;
      k.cyl('bark', 0.13 - i * 0.006, 0.16 - i * 0.006, sh + 0.02, nx, i * sh, nz, 10);
      x = nx; z = nz;
    }
    k.sphere('bark', 0.22, x, h, z, { seg: 12 });
    for (let i = 0; i < 15; i++) {
      const g = new THREE.Group();
      g.position.set(x, h, z);
      g.rotation.y = (i / 15) * Math.PI * 2 + r() * 0.25;
      const leaf = new THREE.Group();
      leaf.rotation.z = i % 3 === 0 ? 0.75 : 0.3 + r() * 0.3;
      g.add(leaf);
      k.root.add(g);
      const geo = new THREE.BoxGeometry(w * 0.5, 0.025, 0.62, 10, 1, 2);
      geo.translate(w * 0.25, 0, 0);
      const p = geo.attributes.position;
      for (let j = 0; j < p.count; j++) { const t = p.getX(j) / (w * 0.5); p.setZ(j, p.getZ(j) * (1 - t * 0.9) * (0.6 + Math.sin(t * Math.PI) * 0.6)); p.setY(j, p.getY(j) - t * t * 1.4); }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, k.M.leaf); m.castShadow = true; m.receiveShadow = true; m.userData.noEdges = true;
      leaf.add(m);
    }
  },
  shrub(k, { w }) { k.tree(0, 0, w / 1.25, 'shrub', 21); },
  hedge(k, { w, d, h }) {
    k.box('leaf', w, h, d, 0, 0, 0).userData.noEdges = true;
    const r = rnd(9);
    for (let x = -w / 2 + 0.3; x < w / 2; x += 0.55) k.sphere('leaf', d * 0.42, x, h - 0.05 + r() * 0.05, (r() - 0.5) * d * 0.3, { sy: 0.55, seg: 12 });
  },
  grasses(k, { w, h }) {
    const r = rnd(7);
    const geos = [];
    for (let i = 0; i < 36; i++) {
      const g = new THREE.ConeGeometry(0.025, h * (0.7 + r() * 0.4), 4);
      g.translate(0, h * 0.45, 0);
      g.rotateZ((r() - 0.5) * 0.7); g.rotateX((r() - 0.5) * 0.7);
      g.translate((r() - 0.5) * w * 0.55, 0, (r() - 0.5) * w * 0.55);
      geos.push(g);
    }
    const merged = mergeGeometries(geos);
    const m = k.mesh(merged, k.M.straw);
    m.userData.noEdges = true;
  },
  flowerbed(k, { w, d, h, mat }) {
    k.box(mat, w, h, 0.08, 0, 0, -d / 2 + 0.04); k.box(mat, w, h, 0.08, 0, 0, d / 2 - 0.04);
    k.box(mat, 0.08, h, d - 0.16, -w / 2 + 0.04, 0, 0); k.box(mat, 0.08, h, d - 0.16, w / 2 - 0.04, 0, 0);
    k.box('earth', w - 0.16, h - 0.06, d - 0.16, 0, 0, 0);
    const r = rnd(3);
    for (let x = -w / 2 + 0.3; x < w / 2 - 0.15; x += 0.36) for (let z = -d / 2 + 0.3; z < d / 2 - 0.15; z += 0.36) {
      k.sphere(r() > 0.55 ? 'bloom' : 'leaf', 0.13 + r() * 0.07, x + (r() - 0.5) * 0.1, h + 0.05, z + (r() - 0.5) * 0.1, { sy: 0.8, seg: 10 }).userData.noEdges = true;
    }
  },
  planter(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    const n = Math.max(1, Math.round(w / 0.7));
    for (let i = 0; i < n; i++) k.tree(-w / 2 + (w / n) * (i + 0.5), 0, Math.min(0.55, d * 0.9), 'shrub', 40 + i, { y: h - 0.1 });
  },
  boulder(k, { w, mat }) { k.rock(0, 0, w / 2.3, 3, mat); },
  stones(k, { w, mat }) {
    k.rock(-w * 0.22, 0, w / 3.6, 5, mat);
    k.rock(w * 0.25, -w * 0.12, w / 5.5, 7, mat);
    k.rock(w * 0.18, w * 0.2, w / 8, 9, mat);
  },
  pond(k, { w, d, mat }) {
    const pts = (s) => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; const f = 1 + 0.08 * Math.sin(3 * a); return [Math.cos(a) * (w / 2 + s) * f, Math.sin(a) * (d / 2 + s) * f]; });
    k.slab('gravel', pts(0.35), -0.02, 0.05);
    k.slab(mat, pts(0), -0.01, 0.06);
  },
  lawn(k, { w, d, h, mat }) { k.box(mat, w, h, d, 0, 0, 0).castShadow = false; },
  paving(k, { w, d, h, mat }) { k.box(mat, w, h, d, 0, 0, 0).castShadow = false; },
  deck(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0);
    k.box('black', w - 0.1, 0.02, 0.02, 0, h * 0.4, d / 2);
  },
  gravelbed(k, { w, d, h, mat }) {
    k.box(mat, w, h, d, 0, 0, 0).castShadow = false;
    for (const sz of [-1, 1]) k.box('steel', w, h + 0.02, 0.01, 0, 0, sz * d / 2);
    for (const sx of [-1, 1]) k.box('steel', 0.01, h + 0.02, d, sx * w / 2, 0, 0);
  },
  path(k, { w, d, h, mat }) {
    const n = Math.max(1, Math.floor(d / 0.72));
    for (let i = 0; i < n; i++) k.box(mat, w * (i % 2 ? 0.82 : 0.95), h, 0.46, (i % 2 ? 0.06 : -0.04) * w, 0, -d / 2 + 0.36 + i * (d / n));
  },
};

function rnd(seed) { let s = seed * 7919 + 13; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

export function buildItem(M, item) {
  const g = new THREE.Group();
  const k = makeKit(M, g);
  const def = CATALOG[item.type] || CATALOG.monolith;
  const spec = { w: item.w ?? def.w, d: item.d ?? def.d, h: item.h ?? def.h, mat: item.mat || def.mat };
  (B[item.type] || B.monolith)(k, spec);
  return g;
}

// place furniture into a kit at x,z with rotation (radians)
export function place(k, type, x, z, ry = 0, over = {}) {
  const g = buildItem(k.M, { type, ...over });
  g.position.set(x, over.y || 0, z);
  g.rotation.y = ry;
  k.root.add(g);
  return g;
}
