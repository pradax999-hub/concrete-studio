// Small modelling kit: boxes, slabs, cylinders, trees and rocks with
// world-scaled UVs, so procedural textures read at true size.
import * as THREE from 'three';
import { worldUV } from './materials.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const smooth = (g) => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-3); m.computeVertexNormals(); return m; };

export function makeKit(M, root = new THREE.Group()) {
  const mesh = (geo, mat, parent = root) => {
    const m = new THREE.Mesh(geo, mat);
    if (mat?.userData?.glass) m.castShadow = false; else m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const resolve = (mat) => (typeof mat === 'string' ? M[mat] : mat);

  const k = {
    root, M, mesh,
    // box with centre x/z and base y. Geometry is baked in world space so textures run continuously.
    box(mat, w, h, d, x = 0, y = 0, z = 0, o = {}) {
      mat = resolve(mat);
      const g = new THREE.BoxGeometry(w, h, d);
      if (o.ry) {
        worldUV(g, mat?.userData?.tile ?? 1);
        const m = mesh(g, mat, o.parent || root);
        m.position.set(x, y + h / 2, z);
        m.rotation.y = o.ry;
        return m;
      }
      g.translate(x, y + h / 2, z);
      worldUV(g, mat?.userData?.tile ?? 1);
      return mesh(g, mat, o.parent || root);
    },
    // box from min/max corners
    span(mat, x0, y0, z0, x1, y1, z1, o) {
      return k.box(mat, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, o);
    },
    cyl(mat, rt, rb, h, x = 0, y = 0, z = 0, seg = 24, o = {}) {
      mat = resolve(mat);
      const g = new THREE.CylinderGeometry(rt, rb, h, seg);
      g.translate(x, y + h / 2, z);
      worldUV(g, mat?.userData?.tile ?? 1);
      return mesh(g, mat, o.parent || root);
    },
    sphere(mat, r, x, y, z, o = {}) {
      mat = resolve(mat);
      const g = new THREE.SphereGeometry(r, o.seg || 24, o.seg ? o.seg / 2 : 16);
      if (o.sy) g.scale(1, o.sy, 1);
      g.translate(x, y, z);
      worldUV(g, mat?.userData?.tile ?? 1);
      return mesh(g, mat, o.parent || root);
    },
    // extruded horizontal slab from plan points [[x,z],...]
    slab(mat, pts, y0, h, o = {}) {
      mat = resolve(mat);
      const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      if (o.holes) for (const hole of o.holes) s.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
      const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: o.curve || 24 });
      g.rotateX(-Math.PI / 2);
      g.translate(0, y0, 0);
      g.computeVertexNormals();
      const mats = Array.isArray(mat) ? mat.map(resolve) : null;
      worldUV(g, (mats ? mats[0] : mat)?.userData?.tile ?? 1);
      return mesh(g, mats || mat, o.parent || root);
    },
    // flight of stairs rising along +dir from (x,z)
    stairs(mat, x, z, w, n, rise, run, dir = 'z', y0 = 0, o = {}) {
      for (let i = 0; i < n; i++) {
        const y = y0 + i * rise;
        if (dir === 'z') k.box(mat, w, rise, run, x, y, z + i * run, o);
        else if (dir === '-z') k.box(mat, w, rise, run, x, y, z - i * run, o);
        else if (dir === 'x') k.box(mat, run, rise, w, x + i * run, y, z, o);
        else k.box(mat, run, rise, w, x - i * run, y, z, o);
      }
    },
    // multi-blob tree
    tree(x, z, s = 1, kind = 'round', seed = 1, o = {}) {
      const r = rand(seed);
      const g = new THREE.Group();
      g.position.set(x, o.y || 0, z);
      if (kind === 'cypress') {
        k.cyl('bark', 0.08 * s, 0.12 * s, 1.2 * s, 0, 0, 0, 8, { parent: g });
        let geo = new THREE.ConeGeometry(0.75 * s, 7 * s, 12, 8);
        geo.translate(0, 4.3 * s, 0);
        geo = smooth(geo);
        jiggle(geo, 0.16 * s, r);
        geo.computeVertexNormals();
        mesh(geo, M.leaf, g).userData.noEdges = true;
      } else if (kind === 'multi') {
        for (let i = 0; i < 3; i++) {
          const a = i * 2.1 + r(), lean = 0.25 + r() * 0.2;
          const t = new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 4.2 * s, 6);
          t.translate(0, 2.1 * s, 0);
          t.rotateZ(Math.cos(a) * lean); t.rotateX(Math.sin(a) * lean);
          mesh(t, M.bark, g);
        }
        for (let i = 0; i < 9; i++) blob(g, (r() - 0.5) * 3.2 * s, (3.6 + r() * 1.8) * s, (r() - 0.5) * 3.2 * s, (0.8 + r() * 0.7) * s, r);
      } else if (kind === 'shrub') {
        for (let i = 0; i < 4; i++) blob(g, (r() - 0.5) * 1.2 * s, 0.35 * s + r() * 0.2 * s, (r() - 0.5) * 1.2 * s, (0.45 + r() * 0.25) * s, r, 0.7);
      } else if (kind === 'maple') {
        const t = new THREE.CylinderGeometry(0.07 * s, 0.14 * s, 2.6 * s, 7);
        t.translate(0, 1.3 * s, 0); t.rotateZ(0.12);
        mesh(t, M.bark, g);
        for (let i = 0; i < 11; i++) {
          const a = r() * Math.PI * 2, rr = r() * 1.9 * s;
          blob(g, Math.cos(a) * rr + 0.3 * s, (2.5 + r() * 1.0) * s, Math.sin(a) * rr, (0.55 + r() * 0.5) * s, r, 0.55);
        }
      } else {
        k.cyl('bark', 0.1 * s, 0.17 * s, 3 * s, 0, 0, 0, 8, { parent: g });
        for (let i = 0; i < 8; i++) blob(g, (r() - 0.5) * 2.4 * s, (3.4 + r() * 1.8) * s, (r() - 0.5) * 2.4 * s, (0.9 + r() * 0.7) * s, r);
      }
      (o.parent || root).add(g);
      return g;
    },
    rock(x, z, s = 1, seed = 1, mat = 'concreteDark', o = {}) {
      const r = rand(seed);
      let g = smooth(new THREE.IcosahedronGeometry(s, 2));
      jiggle(g, s * 0.3, r);
      g.scale(1.2, 0.62, 0.9);
      g.rotateY(r() * 6);
      g.translate(x, (o.y || 0) + s * 0.3, z);
      g.computeVertexNormals();
      worldUV(g, 1.5);
      const m = mesh(g, resolve(mat), o.parent || root);
      m.userData.noEdges = true;
      return m;
    },
  };

  function blob(parent, x, y, z, rad, r, sy = 0.8) {
    let g = smooth(new THREE.IcosahedronGeometry(rad, 2));
    jiggle(g, rad * 0.22, r);
    g.scale(1, sy, 1);
    g.translate(x, y, z);
    g.computeVertexNormals();
    const m = mesh(g, M.leaf, parent);
    m.userData.noEdges = true;
    return m;
  }
  return k;
}

export function rand(seed = 1) {
  let s = (seed * 2654435761) % 2147483647 || 7;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function jiggle(geo, amt, r) {
  const p = geo.attributes.position;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = map.get(key);
    if (!d) { d = [(r() - 0.5) * amt, (r() - 0.5) * amt, (r() - 0.5) * amt]; map.set(key, d); }
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
  }
  p.needsUpdate = true;
}
