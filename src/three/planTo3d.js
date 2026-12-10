// Plan -> 3D group. Walls are split around openings; glass and door leaves are added.
import * as THREE from 'three';
import { worldUV } from './materials.js';
import { buildItem, CATALOG } from './furniture.js';
import { len, wallOpenings, wallJoins } from '../studio/plan.js';

export function buildPlan3D(plan, M) {
  const root = new THREE.Group();
  const add = (geo, mat, ref, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !mat.userData?.glass; m.receiveShadow = true;
    if (ref) m.userData.ref = ref;
    parent.add(m);
    return m;
  };
  // floors
  for (const r of plan.rooms) {
    if (r.pts.length < 3) continue;
    const shape = new THREE.Shape(r.pts.map(([x, y]) => new THREE.Vector2(x, -y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -0.04, 0);
    g.computeVertexNormals();
    const mat = M[r.floor] || M.oak;
    worldUV(g, mat.userData.tile || 1);
    const m = add(g, mat, { kind: 'room', id: r.id });
    m.castShadow = false;
  }
  // walls
  for (const w of plan.walls) {
    const L = len(w);
    if (L < 0.01) continue;
    const H = w.h ?? plan.wallH, T = w.t;
    const mat = M[w.mat] || M.concrete;
    const ops = wallOpenings(plan, w);
    const j = wallJoins(plan, w);
    const ea = j.a ? T / 2 : 0, eb = j.b ? T / 2 : 0;
    const grp = new THREE.Group();
    grp.position.set(w.x1, 0, w.y1);
    grp.rotation.y = -Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
    root.add(grp);
    const ref = { kind: 'wall', id: w.id };
    const piece = (s0, s1, y0, y1) => {
      if (s1 - s0 < 0.005 || y1 - y0 < 0.005) return;
      const g = new THREE.BoxGeometry(s1 - s0, y1 - y0, T);
      g.translate((s0 + s1) / 2, (y0 + y1) / 2, 0);
      worldUV(g, mat.userData.tile || 1);
      add(g, mat, ref, grp);
    };
    let cur = -ea;
    for (const o of ops) {
      piece(cur, o.a, 0, H);
      const top = Math.min(H, o.sill + o.h);
      piece(o.a, o.b, 0, o.sill);
      piece(o.a, o.b, top, H);
      const oref = { kind: 'opening', id: o.id };
      if (o.kind === 'window') {
        const g = new THREE.BoxGeometry(o.w, top - o.sill, 0.03);
        g.translate(o.pos, (o.sill + top) / 2, 0);
        add(g, M.glass, oref, grp);
        for (const [x0, x1, y0, y1] of [[o.a, o.a + 0.05, o.sill, top], [o.b - 0.05, o.b, o.sill, top], [o.a, o.b, o.sill, o.sill + 0.05], [o.a, o.b, top - 0.05, top]]) {
          const f = new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.07);
          f.translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
          add(f, M.black, oref, grp);
        }
      } else {
        const leaf = new THREE.Group();
        leaf.position.set(o.a + 0.02, 0, T / 2);
        leaf.rotation.y = o.flip ? 0.5 : -0.5;
        grp.add(leaf);
        const g = new THREE.BoxGeometry(o.w - 0.04, top - 0.02, 0.045);
        g.translate((o.w - 0.04) / 2, (top - 0.02) / 2, 0.02);
        worldUV(g, 2);
        add(g, M.oak, oref, leaf);
      }
      cur = o.b;
    }
    piece(cur, L + eb, 0, H);
  }
  // items
  for (const it of plan.items) {
    const def = CATALOG[it.type];
    if (!def) continue;
    const g = buildItem(M, { ...it, w: it.w ?? def.w, d: it.d ?? def.d, h: it.h ?? def.h, mat: it.mat ?? def.mat });
    g.position.set(it.x, 0, it.y);
    g.rotation.y = -(it.rot || 0) * Math.PI / 180;
    g.userData.ref = { kind: 'item', id: it.id };
    g.traverse(o => { if (o.isMesh) o.userData.ref = { kind: 'item', id: it.id }; });
    root.add(g);
  }
  return root;
}
