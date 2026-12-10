// The eight lab projects, modelled procedurally. Each entry returns its scene
// and the light, sky and cameras it is studied under.
import * as THREE from 'three';
import { makeKit, rand } from './kit.js';
import { place } from './furniture.js';
import { worldUV } from './materials.js';

function ground(k, mat = 'earth', r = 320, y = 0) {
  const g = new THREE.CircleGeometry(r, 72);
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  worldUV(g, k.M[mat].userData.tile);
  const m = k.mesh(g, k.M[mat]);
  m.castShadow = false;
  m.userData.noEdges = true;
  m.userData.ground = true;
  return m;
}

function blobPts(cx, cz, R, n, f) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = R * f(a);
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return pts;
}

function lights(k, list) {
  for (const [x, y, z, I = 12, d = 14] of list) {
    const l = new THREE.PointLight(0xffc489, I, d, 2);
    l.position.set(x, y, z);
    k.root.add(l);
  }
}

const DUSK = { top: [0.012, 0.013, 0.016], horizon: [0.2, 0.18, 0.165], bottom: [0.02, 0.02, 0.02] };
const GREY = { top: [0.03, 0.033, 0.036], horizon: [0.26, 0.255, 0.25], bottom: [0.03, 0.03, 0.03] };
const NIGHT = { top: [0.006, 0.008, 0.014], horizon: [0.12, 0.105, 0.11], bottom: [0.01, 0.01, 0.012], sun: 0.05 };

export const SCENES = {
  'brutalist-villa': {
    hour: 17.1, sky: DUSK, fog: 0.0055, focus: [3, 4, 2, 26], skyI: 1.25, sunI: 3.4,
    orbit: { min: 8, max: 90, maxPolar: 1.5, target: [2, 4, 1] },
    cams: [
      { name: 'Підхід', pos: [27, 4.2, 30], target: [2.5, 4.6, 0], fov: 38 },
      { name: 'Басейн', pos: [17, 1.3, 15], target: [-2, 4.2, 3], fov: 42 },
      { name: 'Консоль', pos: [13.6, 1.0, 7.2], target: [11, 6.4, 0], fov: 50 },
      { name: 'З висоти', pos: [-32, 26, 34], target: [2, 3, 0], fov: 36 },
    ],
    shots: { cover: [0, 1600, 1000], wide: [3, 2400, 1350], detail: [1, 1200, 1500] },
    build(k) {
      ground(k, 'earth');
      const D = 'concreteSmooth';
      k.span(D, -16, 0, -9, 16, 0.3, 6.5);
      k.span(D, -16, 0, 11.5, 16, 0.3, 13);
      k.span(D, -16, 0, 6.5, -7, 0.3, 11.5);
      k.span(D, 11, 0, 6.5, 16, 0.3, 11.5);
      k.span('concreteDark', -7, -0.4, 6.5, 11, 0.1, 11.5);
      k.span('water', -7, 0.1, 6.55, 11, 0.2, 11.45);
      // glazed ground floor
      k.span('glass', -7, 0.3, -4, 7, 3.6, 3.2);
      k.span('oak', -7, 0.3, -4, 7, 0.32, 3.2);
      k.span('concrete', -6.6, 0.3, -3.8, -3.6, 3.6, 1.2);
      k.span('concreteDark', 3.4, 0.3, -3.8, 5.6, 3.6, -0.6);
      for (let x = -7; x <= 7.01; x += 1.75) k.span('steel', x - 0.03, 0.32, 3.16, x + 0.03, 3.6, 3.24);
      place(k, 'sofa', 0, 0.2, 0, { y: 0.32 });
      place(k, 'lamp', 2, -1.5, 0, { y: 0.32 });
      place(k, 'dining', -1, -2.6, 0, { y: 0.32 });
      k.span('concrete', -8.3, 0, -6.5, -7.4, 3.6, 5.5);
      // the bar
      k.span('concrete', -9.5, 3.6, -4.5, 14.5, 4.6, 4.5);
      k.span('concrete', -9.5, 6.5, -4.5, 14.5, 7.4, 4.5);
      k.span('concrete', -9.5, 4.6, -4.5, 14.5, 6.5, -3.7);
      k.span('concrete', -9.5, 4.6, -3.7, -8.2, 6.5, 4.5);
      k.span('concrete', 13.2, 4.6, -3.7, 14.5, 6.5, 4.5);
      k.span('glass', -8.2, 4.6, 3.0, 13.2, 6.5, 3.08);
      k.span('oak', -8.2, 4.6, -3.7, 13.2, 4.62, 3.0);
      place(k, 'shelf', 2, -3.45, 0, { y: 4.62, w: 6 });
      place(k, 'armchair', 6, 0.5, -0.4, { y: 4.62 });
      place(k, 'armchair', 8, 0.8, 0.3, { y: 4.62 });
      place(k, 'lamp', 10.5, 1, 0, { y: 4.62 });
      place(k, 'desk', -4, -1.5, 0, { y: 4.62 });
      lights(k, [[10.5, 6.0, 1, 6, 9], [-4, 6.2, -1, 5, 9], [0, 3.2, 0, 6, 10]]);
      // top pavilion
      k.span('concrete', -8, 7.4, -4, -7.4, 9.9, 3);
      k.span('concrete', 0.4, 7.4, -4, 1, 9.9, 3);
      k.span('concrete', -8, 9.9, -4, 1, 10.3, 3);
      k.span('concrete', -7.4, 7.4, -4, 0.4, 9.9, -3.6);
      k.span('glass', -7.4, 7.4, 2.2, 0.4, 9.9, 2.26);
      // roof terrace parapet
      k.span('concrete', 1, 7.4, 4.3, 14.5, 8.25, 4.5);
      k.span('concrete', 14.3, 7.4, -4.5, 14.5, 8.25, 4.5);
      place(k, 'plant', 10, -2, 0, { y: 7.4, h: 1.8, w: 1.2 });
      // landscape
      k.span('concreteDark', -24, 0, -14, -10, 1.1, -13.6);
      k.span('concreteDark', 18, 0, -12, 18.4, 0.8, 8);
      k.tree(-19, -3, 1.15, 'multi', 3);
      k.tree(21, -8, 1.3, 'round', 5);
      k.tree(24, 4, 0.9, 'round', 9);
      for (let i = 0; i < 6; i++) k.tree(-26 + i * 2.6, -17 - (i % 2), 1.05 + (i % 3) * 0.12, 'cypress', 20 + i);
      k.rock(13.5, 14.5, 0.8, 2); k.rock(15.2, 15.6, 0.5, 4); k.rock(-12, 15, 1.1, 6);
      k.tree(-14, 16, 0.6, 'shrub', 31); k.tree(9, 16.5, 0.7, 'shrub', 33);
    },
  },

  'concrete-residence': {
    hour: 9.6, sky: GREY, fog: 0.005, focus: [0, 3, -3, 30], skyI: 1.35, sunI: 3.3,
    orbit: { min: 8, max: 110, maxPolar: 1.5, target: [0, 3, 0] },
    cams: [
      { name: 'Фасад', pos: [6, 3.2, 42], target: [0, 2.6, 0], fov: 38 },
      { name: 'Ребра', pos: [23, 1.8, 12.5], target: [6, 3, 4.5], fov: 42 },
      { name: 'Вхід', pos: [-3.2, 1.7, 14], target: [1, 2.8, 3], fov: 44 },
      { name: 'З висоти', pos: [34, 30, 36], target: [0, 2, -4], fov: 36 },
    ],
    shots: { cover: [1, 1200, 1500], wide: [0, 2400, 1350], detail: [2, 1500, 1500] },
    build(k) {
      ground(k, 'earth');
      k.span('gravel', -26, 0, 6, 26, 0.03, 18);
      k.span('concreteDark', -19, 0, -6, 19, 0.9, 6.2);
      k.span('concrete', -19, 0.9, -6, 19, 4.6, -5.6);
      k.span('concrete', -19, 0.9, -5.6, -18.6, 4.6, 4.0);
      k.span('concrete', 18.6, 0.9, -5.6, 19, 4.6, 4.0);
      k.span('glass', -18.6, 0.9, 3.9, -2.6, 4.6, 3.98);
      k.span('glass', 2.6, 0.9, 3.9, 18.6, 4.6, 3.98);
      k.span('glass', -2.6, 0.9, 1.6, 2.6, 4.6, 1.68);
      k.span('concrete', -2.7, 0.9, 1.6, -2.5, 4.6, 4.0);
      k.span('concrete', 2.5, 0.9, 1.6, 2.7, 4.6, 4.0);
      k.span('oak', -18.6, 0.9, -5.6, 18.6, 0.93, 4.0);
      k.span('concrete', -19.6, 4.6, -6.6, 19.6, 5.3, 6.1);
      for (let x = -18.4; x <= 18.41; x += 1.25) {
        if (Math.abs(x) < 3) continue;
        k.span('concrete', x - 0.13, 0.9, 4.25, x + 0.13, 4.6, 6.1);
      }
      k.stairs('concreteSmooth', 0, 8.2, 5, 3, 0.3, 0.6, '-z');
      k.span('concreteDark', -16, -0.3, 8.6, -3.8, 0.06, 11);
      k.span('water', -15.9, 0.06, 8.7, -3.9, 0.08, 10.9);
      place(k, 'sofa', -10, -1, 0, { y: 0.93 });
      place(k, 'coffee', -10, 0.6, 0, { y: 0.93 });
      place(k, 'dining', 10, -1.5, 0, { y: 0.93 });
      for (const cx of [9, 10, 11]) { place(k, 'chair', cx, -0.8, Math.PI, { y: 0.93 }); place(k, 'chair', cx, -2.2, 0, { y: 0.93 }); }
      place(k, 'lamp', -13, -2, 0, { y: 0.93 });
      place(k, 'monolith', 0, -1, 0, { y: 0.93, h: 2.4 });
      place(k, 'tree', 0, -3.5, 0, { y: 0.93, h: 3.4 });
      lights(k, [[-10, 3.6, -1, 5, 9], [10, 3.6, -1.5, 5, 9]]);
      // rear wing
      k.span('concrete', -19, 0, -24, -9, 5.3, -6);
      for (let z = -21; z <= -9; z += 3) k.span('black', -9.02, 1.2, z, -8.95, 4.2, z + 0.35);
      k.tree(14, -14, 1.3, 'multi', 7);
      k.tree(24, -6, 1.1, 'round', 11);
      k.tree(-24, 2, 1.2, 'round', 13);
      for (let i = 0; i < 8; i++) k.tree(-4 + i * 3, -20 - (i % 2) * 1.2, 1 + (i % 3) * 0.1, 'cypress', 40 + i);
      k.tree(20, 10, 0.7, 'shrub', 5); k.tree(-21, 11, 0.8, 'shrub', 6);
    },
  },

  'japanese-house': {
    hour: 10.6, sky: { top: [0.04, 0.043, 0.046], horizon: [0.3, 0.295, 0.285], bottom: [0.04, 0.04, 0.04] }, fog: 0.006, focus: [2, 1.5, 0, 22], skyI: 1.4, sunI: 3.2, sunRotate: 15,
    orbit: { min: 6, max: 80, maxPolar: 1.5, target: [1, 1.5, 0] },
    cams: [
      { name: 'Сад', pos: [-3, 2.3, 22], target: [1.5, 1.7, 0], fov: 38 },
      { name: 'Енгава', pos: [10.5, 1.35, 9], target: [-2, 1.5, 1.5], fov: 44 },
      { name: 'Чайна', pos: [20, 2, 12], target: [13, 1.5, -1], fov: 40 },
      { name: 'З висоти', pos: [26, 22, 28], target: [2, 0, 0], fov: 36 },
    ],
    shots: { cover: [0, 1200, 1600], wide: [3, 2400, 1350], detail: [1, 1500, 1200] },
    build(k) {
      ground(k, 'earth');
      k.span('raked', -15.7, 0, 6.2, 22, 0.05, 15);
      k.span('concreteDark', -9.6, 0, -6.2, 9.6, 0.45, 5.6);
      k.span('hinoki', -9.9, 0.45, -6.4, 9.9, 0.55, 5.9);
      k.span('charred', -9, 0.55, -6.1, 9, 3.3, -5.75);
      k.span('charred', -9, 0.55, -5.75, -8.7, 3.3, 2);
      k.span('charred', 8.7, 0.55, -5.75, 9, 3.3, 2);
      k.span('glass', -8.7, 0.55, 1.97, 8.7, 3.3, 2.03);
      const bays = 8, bw = 17.4 / bays;
      for (let i = 0; i < bays; i++) {
        if (i === 2 || i === 3 || i === 6) continue;
        const x0 = -8.7 + i * bw + (i % 2 ? 0.3 : 0);
        k.span('shoji', x0, 0.55, 1.86, x0 + bw, 3.3, 1.92);
      }
      for (let x = -9.6; x <= 9.61; x += 2.4) k.span('black', x - 0.06, 0.55, 5.44, x + 0.06, 3.3, 5.56);
      k.span('black', -11.2, 3.3, -7.6, 11.2, 3.46, 7.2);
      place(k, 'coffee', -2, -1.5, 0, { y: 0.55, w: 1.8, d: 0.9, h: 0.3, mat: 'hinoki' });
      for (const [x, z] of [[-3.2, -1.5], [-0.8, -1.5], [-2, -2.6], [-2, -0.4]]) k.box('fabricLight', 0.6, 0.1, 0.6, x, 0.55, z);
      place(k, 'plant', 6, -4.5, 0, { y: 0.55 });
      lights(k, [[-2, 2.8, -2, 4, 8], [5, 2.8, -3, 3, 8]]);
      // walkway + tea room
      k.span('hinoki', 9.9, 0.3, -1.2, 14, 0.4, 0.6);
      k.span('black', 9.9, 2.8, -1.6, 14, 2.92, 1.0);
      for (const x of [11.3, 12.7]) for (const z of [-1.4, 0.8]) k.span('black', x - 0.05, 0.4, z - 0.05, x + 0.05, 2.8, z + 0.05);
      k.span('concreteDark', 14, 0, -3.5, 19.5, 0.4, 2.5);
      k.span('hinoki', 14, 0.4, -3.5, 19.5, 0.48, 2.5);
      k.span('charred', 14.2, 0.48, -3.3, 19.3, 2.7, -3.0);
      k.span('charred', 19.0, 0.48, -3.0, 19.3, 2.7, 2.2);
      k.span('shoji', 14.3, 0.48, 1.9, 18.9, 2.7, 1.96);
      k.span('black', 13.4, 2.7, -4.2, 20.1, 2.84, 3.4);
      // garden
      k.rock(-4, 9.5, 0.7, 3, 'concreteDark', { y: 0.05 });
      k.rock(-2.6, 10.4, 0.55, 8, 'concreteDark', { y: 0.05 });
      k.rock(5.5, 8.6, 0.9, 11, 'concreteDark', { y: 0.05 });
      k.rock(12, 11.5, 0.7, 14, 'concreteDark', { y: 0.05 });
      k.tree(-4.3, 9.6, 0.45, 'shrub', 2, { y: 0.05 });
      k.tree(6.6, 9.3, 0.5, 'shrub', 4, { y: 0.05 });
      k.tree(-12, 9, 1.1, 'maple', 17);
      k.tree(17, 7.5, 0.85, 'maple', 19);
      k.span('concreteSmooth', -16, 0, -12.3, 23, 2.4, -12);
      k.span('concreteSmooth', -16, 0, -12, -15.7, 2.4, 15);
      for (let i = 0; i < 5; i++) k.tree(-12 + i * 7, -15 - (i % 2), 1.3, 'round', 60 + i);
      k.span('travertine', -1.2, 0.05, 5.9, 1.2, 0.12, 6.6);
      k.span('travertine', -0.8, 0.05, 7.2, 0.8, 0.12, 7.8);
    },
  },

  'luxury-penthouse': {
    hour: 19.65, sky: NIGHT, fog: 0.0042, focus: [-1, 2.5, 1, 17], skyI: 0.7, sunI: 2.2, sunRotate: -20, envI: 0.35, exposure: 1.25,
    orbit: { min: 5, max: 120, maxPolar: 1.62, target: [0, 2.5, 1] },
    cams: [
      { name: 'Тераса', pos: [21, 8, 25], target: [-1, 2.4, 2], fov: 38 },
      { name: 'Басейн', pos: [-15, 1.4, 14], target: [3, 2.2, 3], fov: 42 },
      { name: 'Вітальня', pos: [6.8, 1.6, 4.4], target: [-4, 1.4, -3], fov: 48 },
      { name: 'Панорама', pos: [46, 24, 48], target: [0, 0, 0], fov: 34 },
    ],
    shots: { cover: [0, 1600, 1200], wide: [3, 2400, 1350], detail: [2, 1200, 1500] },
    build(k) {
      ground(k, 'concreteDark', 700, -82);
      k.span('tower', -12, -82, -9, 12, -0.4, 9);
      const r = rand(77);
      for (let i = 0; i < 90; i++) {
        const a = r() * Math.PI * 2, d = 42 + r() ** 0.7 * 300;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        const top = -70 + r() ** 1.6 * (d > 120 ? 140 : 70);
        const w = 10 + r() * 18, dd = 10 + r() * 18;
        k.span('tower', x - w / 2, -82, z - dd / 2, x + w / 2, top, z + dd / 2);
      }
      k.span('concreteSmooth', -14, -0.4, -11, 14, 0, 11);
      k.span('travertine', -14, 0, -11, 14, 0.05, 7.4);
      k.span('travertine', 8, 0, 7.4, 14, 0.05, 11);
      k.span('concreteDark', -14, -0.6, 7.4, 8, 0.03, 11);
      k.span('water', -13.9, 0.0, 7.5, 7.9, 0.045, 10.95);
      k.span('glass', -9, 0.05, -7, 9, 3.6, 6);
      for (let x = -9; x <= 9.01; x += 1.5) k.span('steel', x - 0.025, 0.05, 5.97, x + 0.025, 3.6, 6.03);
      for (let z = -7; z <= 6.01; z += 1.625) { k.span('steel', -9.03, 0.05, z - 0.025, -8.97, 3.6, z + 0.025); k.span('steel', 8.97, 0.05, z - 0.025, 9.03, 3.6, z + 0.025); }
      k.span('oak', -9, 0.05, -7, 9, 0.07, 6);
      k.span('concreteSmooth', -10, 3.6, -8, 10, 4.0, 7);
      k.span('concrete', -9, 0.07, -7, -3, 3.6, -6.6);
      place(k, 'rug', -3, 1, 0, { w: 4.2, d: 3, y: 0.07 });
      place(k, 'sofa', -3, -0.6, 0, { y: 0.07, w: 3.2 });
      place(k, 'coffee', -3, 1.2, 0, { y: 0.07 });
      place(k, 'armchair', -0.4, 2.2, -1.9, { y: 0.07 });
      place(k, 'armchair', -5.6, 2.2, 1.9, { y: 0.07 });
      place(k, 'island', 4.5, -3.6, 0, { y: 0.07 });
      place(k, 'dining', 4.5, 1.6, 0, { y: 0.07 });
      for (const cx of [3.6, 5.4]) { place(k, 'chair', cx, 2.4, Math.PI, { y: 0.07 }); place(k, 'chair', cx, 0.8, 0, { y: 0.07 }); }
      place(k, 'lamp', -6.4, -1, 0, { y: 0.07 });
      place(k, 'plant', 7.8, 4.8, 0, { y: 0.07 });
      for (const x of [3.6, 4.5, 5.4]) { k.cyl('steel', 0.005, 0.005, 1.4, x, 2.2, 1.6, 4); k.cyl('lamp', 0.11, 0.11, 0.12, x, 2.1, 1.6, 16); }
      lights(k, [[-3, 3.0, 0.5, 14, 12], [4.5, 2.6, 1.6, 12, 10], [4.5, 3.0, -3.5, 8, 9], [-1, 6, -1, 8, 10]]);
      // upper level + canopy
      k.span('glass', -6, 4.0, -6, 4, 7.2, 3);
      k.span('oak', -6, 4.0, -6, 4, 4.02, 3);
      place(k, 'bed', -2, -3.5, 0, { y: 4.02 });
      k.span('concrete', -9, 7.2, -9, 9, 7.6, 6);
      for (const [x, z] of [[-8.6, -8.6], [8.6, -8.6], [-8.6, 5.6], [8.6, 5.6]]) k.cyl('steel', 0.07, 0.07, 3.2, x, 4.0, z, 10);
      k.span('glass', 8, 0.05, 10.95, 14, 1.1, 11);
      k.span('glass', 13.95, 0.05, -11, 14, 1.1, 11);
      k.span('glass', -14, 0.05, -11, -13.95, 1.1, 7.4);
      place(k, 'armchair', 11, 8.6, -0.6, { y: 0.05, mat: 'fabricLight' });
      place(k, 'armchair', 12, 6.4, -1.2, { y: 0.05, mat: 'fabricLight' });
      place(k, 'plant', 12.6, -9.5, 0, { y: 0.05, h: 2, w: 1 });
      place(k, 'plant', -12.6, -9.5, 0, { y: 0.05, h: 2, w: 1 });
    },
  },

  'modern-interior': {
    hour: 8.6, sky: { top: [0.08, 0.085, 0.09], horizon: [0.5, 0.48, 0.45], bottom: [0.05, 0.05, 0.05] }, fog: 0, focus: [0, 3.5, 0, 13], skyI: 2.6, sunI: 4.6, envI: 0.22, exposure: 1.6, interior: { min: [-6.6, 0.4, -4.1], max: [6.6, 6.5, 4.1] },
    orbit: { min: 0.6, max: 40, maxPolar: 2.6, target: [-2, 2.0, -1.5] },
    cams: [
      { name: 'Вітальня', pos: [5.7, 1.55, 3.9], target: [-4, 1.9, -2.2], fov: 52 },
      { name: 'Вікно', pos: [-5.8, 1.6, 3.7], target: [6, 2.2, -2.5], fov: 52 },
      { name: 'Антресоль', pos: [-5.4, 5.2, -2.6], target: [3, 0.6, 2], fov: 50 },
      { name: 'Камін', pos: [-1.2, 1.2, 3.6], target: [-7, 1.2, -0.5], fov: 46 },
    ],
    shots: { cover: [0, 1200, 1500], wide: [1, 2400, 1350], detail: [3, 1500, 1200] },
    build(k) {
      ground(k, 'earth', 200, -0.3);
      k.span('travertine', -7.3, -0.3, -4.8, 7.3, 0, 4.8);
      k.span('concreteSmooth', -7.3, 0, -4.8, 7.3, 7, -4.5);
      k.span('concreteSmooth', -7.3, 0, 4.5, 7.3, 7, 4.8);
      k.span('concrete', -7.3, 0, -4.5, -7, 7, 4.5);
      k.span('concreteSmooth', 7, 0, -4.5, 7.3, 0.3, 4.5);
      k.span('concreteSmooth', 7, 6.2, -4.5, 7.3, 7, 4.5);
      k.span('glass', 7.1, 0.3, -4.5, 7.16, 6.2, 4.5);
      for (let z = -4.5; z <= 4.51; z += 1.5) k.span('steel', 7.0, 0.3, z - 0.035, 7.08, 6.2, z + 0.035);
      k.span('steel', 7.0, 3.08, -4.5, 7.08, 3.15, 4.5);
      // ceiling with skylight slot along the board-formed wall
      k.span('concreteSmooth', -5.8, 7, -4.8, 7.3, 7.4, 4.8);
      k.span('concreteSmooth', -7.3, 7.4, -4.8, -5.8, 7.6, 4.8).visible = false;
      k.span('glass', -7, 7.36, -4.5, -5.8, 7.4, 4.5);
      // mezzanine + stair
      k.span('concreteSmooth', -7, 3.4, -4.5, -2.4, 3.7, -1.2);
      k.span('glass', -2.42, 3.7, -4.5, -2.38, 4.75, -1.2);
      k.span('glass', -7, 3.7, -1.22, -2.4, 4.75, -1.18);
      for (let i = 0; i < 12; i++) k.box('concreteSmooth', 0.3, 0.09, 1.0, 1.5 - i * 0.3, 0.2 + i * 0.27, -4.0);
      place(k, 'desk', -4.8, -3.6, 0, { y: 3.7 });
      place(k, 'shelf', -4.6, -4.3, 0, { y: 3.7, h: 2.4, w: 3 });
      // fireplace
      k.span('black', -7.0, 0.35, -1.3, -6.95, 0.95, 1.3);
      k.span('lamp', -7.0, 0.42, -1.1, -6.93, 0.62, 1.1);
      k.span('concreteDark', -6.95, 0, -1.6, -6.1, 0.35, 1.6);
      lights(k, [[-6.4, 0.6, 0, 3, 5]]);
      // living
      place(k, 'rug', -3.6, 0.2, 0, { w: 4.2, d: 3.2 });
      place(k, 'sofa', -2.4, 0.2, -Math.PI / 2, { w: 3.0 });
      place(k, 'coffee', -4.2, 0.2, Math.PI / 2, { w: 1.5, d: 0.8 });
      place(k, 'armchair', -4.6, 2.6, Math.PI * 0.85);
      place(k, 'lamp', -1.6, 2.4, 0);
      place(k, 'monolith', -6.2, -3.6, 0, { h: 2.0, w: 0.7 });
      place(k, 'plant', 6.0, -3.7, 0, { h: 2.4, w: 1.1 });
      place(k, 'dining', 4.6, -2.2, Math.PI / 2, { w: 2.6 });
      for (const cz of [-3.1, -2.2, -1.3]) { place(k, 'chair', 4.0, cz, Math.PI / 2); place(k, 'chair', 5.2, cz, -Math.PI / 2); }
      for (const z of [-3.0, -2.2, -1.4]) { k.cyl('steel', 0.004, 0.004, 3.4, 4.6, 3.6, z, 4); k.cyl('lamp', 0.16, 0.05, 0.22, 4.6, 3.4, z, 18); }
      // outside
      for (let i = 0; i < 6; i++) k.tree(13 + (i % 3) * 5, -10 + i * 4.5, 1.1 + (i % 2) * 0.2, i % 2 ? 'multi' : 'round', 80 + i, { y: -0.3 });
    },
  },

  'experimental-landscape': {
    hour: 16.4, sky: GREY, fog: 0.0042, focus: [6, 3, 0, 44], skyI: 1.3, sunI: 3.4,
    orbit: { min: 10, max: 160, maxPolar: 1.48, target: [4, 3, 0] },
    cams: [
      { name: 'З висоти', pos: [40, 30, 44], target: [6, 1, -2], fov: 38 },
      { name: 'Лінія', pos: [44, 2.2, 21], target: [20, 6.5, -2.5], fov: 40 },
      { name: 'Тераси', pos: [-32, 9, 36], target: [0, 3, 0], fov: 40 },
      { name: 'Вершина', pos: [-6, 9.4, 9], target: [12, 6, -3], fov: 46 },
    ],
    shots: { cover: [0, 2000, 1000], wide: [2, 2400, 1350], detail: [1, 1400, 1400] },
    build(k) {
      ground(k, 'gravel');
      const r = rand(5);
      const levels = 8;
      for (let i = 0; i < levels; i++) {
        const R = 30 - i * 3.7;
        const cx = i * 0.9, cz = -i * 0.7;
        const ph = r() * 6;
        const pts = blobPts(cx, cz, R, 120, a => 1 + 0.09 * Math.sin(2 * a + ph) + 0.05 * Math.sin(5 * a + i));
        k.slab(['raked', 'concrete'], pts, i * 0.9 - 0.9, 1.8);
        for (let t = 0; t < 7 - i * 0.6; t++) {
          const a = r() * Math.PI * 2, rr = R - 1.6;
          const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
          if (z > 2 && Math.abs(x - 6) < 30 && Math.abs(z + 2.5) < 3) continue;
          k.tree(x, z, 0.85 + r() * 0.3, r() > 0.45 ? 'cypress' : 'round', 100 + i * 10 + t, { y: (i + 1) * 0.9 - 0.9 + 0.9 });
        }
      }
      const topY = levels * 0.9;
      // the line: a straight concrete deck leaving the summit
      k.span('concrete', -4, topY - 0.5, -3.7, 46, topY, -1.3);
      k.span('concreteSmooth', -4, topY, -3.7, 46, topY + 1.05, -3.5);
      k.span('glass', -4, topY, -1.33, 46, topY + 1.05, -1.3);
      for (const x of [14, 24]) k.span('concrete', x - 0.3, 0, -3.4, x + 0.3, topY - 0.5, -1.6);
      // pond under the cantilever
      k.slab('water', blobPts(36, -2, 10, 64, a => 1 + 0.12 * Math.sin(3 * a)), -0.02, 0.06);
      // summit pavilion
      k.span('concrete', -2.5, topY, -6, 2.5, topY + 3.2, -5.6);
      k.span('concrete', -2.5, topY + 3.2, -6, 2.5, topY + 3.6, 1);
      k.span('concrete', -2.5, topY, -5.6, -2.1, topY + 3.2, 1);
      for (let i = 0; i < 5; i++) k.rock(28 + i * 3, 9 + (i % 2) * 2, 0.6 + (i % 3) * 0.3, 40 + i);
      for (let i = 0; i < 10; i++) k.tree(48 + r() * 30, -30 + r() * 60, 1 + r() * 0.4, 'round', 200 + i);
    },
  },

  'organic-architecture': {
    hour: 15.2, sky: DUSK, fog: 0.004, focus: [0, 12, 0, 30], skyI: 1.35, sunI: 3.4, sunRotate: 10,
    orbit: { min: 10, max: 140, maxPolar: 1.52, target: [0, 11, 0] },
    cams: [
      { name: 'Підхід', pos: [30, 3, 34], target: [0, 12.5, 0], fov: 46 },
      { name: 'Плити', pos: [17, 15, 15], target: [0, 12.5, 0], fov: 44 },
      { name: 'З висоти', pos: [-38, 30, 40], target: [0, 12, 0], fov: 38 },
      { name: 'Сад', pos: [-20, 1.7, 24], target: [0, 9, 0], fov: 46 },
    ],
    shots: { cover: [0, 1400, 1400], wide: [3, 2400, 1350], detail: [2, 1200, 1500] },
    build(k) {
      ground(k, 'earth');
      const levels = 7, ff = 3.6;
      const rad = (i) => (a) => 1 + 0.16 * Math.sin(3 * a + i * 0.55) + 0.07 * Math.sin(5 * a - i * 0.9);
      const r = rand(9);
      for (let i = 0; i < levels; i++) {
        const y = i * ff;
        const R = 12.5 - Math.abs(i - 3) * 0.35;
        const pts = blobPts(0, 0, R, 140, rad(i));
        k.slab('plaster', pts, y, 0.45);
        if (i < levels - 1) {
          const core = blobPts(0, 0, R * 0.68, 100, a => 1 + 0.1 * Math.sin(3 * a + i * 0.55));
          k.slab('glass', core, y + 0.45, ff - 0.45);
          k.slab('oak', core, y + 0.45, 0.02);
          for (let c = 0; c < 14; c++) {
            const a = (c / 14) * Math.PI * 2, rr = R * 0.68 * (1 + 0.1 * Math.sin(3 * a + i * 0.55)) + 0.35;
            k.cyl('white', 0.1, 0.1, ff - 0.45, Math.cos(a) * rr, y + 0.45, Math.sin(a) * rr, 10);
          }
          for (let p = 0; p < 9; p++) {
            const a = r() * Math.PI * 2, f = rad(i)(a) * R - 0.8;
            k.tree(Math.cos(a) * f, Math.sin(a) * f, 0.45 + r() * 0.25, 'shrub', 300 + i * 20 + p, { y: y + 0.45 });
          }
          if (i % 2 === 0) place(k, 'sofa', Math.cos(i) * R * 0.45, Math.sin(i) * R * 0.45, -i, { y: y + 0.47 });
          lights(k, [[0, y + 3, 0, 6, 12]]);
        }
      }
      k.slab('glass', blobPts(0, 0, 5.5, 80, a => 1 + 0.1 * Math.sin(3 * a)), (levels - 1) * ff + 0.45, 2.6);
      k.slab('plaster', blobPts(0, 0, 6.4, 80, a => 1 + 0.1 * Math.sin(3 * a)), (levels - 1) * ff + 3.05, 0.3);
      k.slab('water', blobPts(-16, 14, 9, 80, a => 1 + 0.18 * Math.sin(2 * a + 1)), -0.02, 0.06);
      k.slab('concreteSmooth', blobPts(14, 16, 6, 60, a => 1 + 0.2 * Math.sin(3 * a)), 0, 0.08);
      for (let i = 0; i < 14; i++) {
        const a = r() * Math.PI * 2, d = 22 + r() * 30;
        k.tree(Math.cos(a) * d, Math.sin(a) * d, 0.9 + r() * 0.5, r() > 0.3 ? 'round' : 'multi', 400 + i);
      }
    },
  },

  'material-experiments': {
    hour: 16.3, sky: GREY, fog: 0, focus: [0, 3, 0, 15], skyI: 2.4, sunI: 4.4, sunRotate: -8, envI: 0.25, exposure: 1.55,
    orbit: { min: 2, max: 40, maxPolar: 1.5, target: [-0.5, 1.2, -1.5] },
    cams: [
      { name: 'Зала', pos: [9.5, 2.5, 12], target: [-1, 1.2, -1.5], fov: 40 },
      { name: 'Світло', pos: [-9.5, 1.5, 5.5], target: [2, 1.1, -2], fov: 44 },
      { name: 'Зразки', pos: [3.8, 2.2, 4.8], target: [-1.5, 1, -2.5], fov: 42 },
      { name: 'План', pos: [0, 24, 0.1], target: [0, 0, 0], fov: 40 },
    ],
    shots: { cover: [0, 1200, 1500], wide: [1, 2400, 1350], detail: [2, 1400, 1400] },
    build(k) {
      ground(k, 'earth', 200, -0.3);
      k.span('concreteDark', -12, -0.3, -7, 12, 0, 7);
      k.span('concrete', -12, 0, -7.3, 12.3, 6, -7);
      k.span('concreteSmooth', -12.3, 0, -7.3, -12, 4.2, 7);
      k.span('concreteSmooth', -12.3, 5.0, -7.3, -12, 6, 7);
      k.span('glass', -12.2, 4.2, -7, -12.15, 5.0, 7);
      k.span('concreteSmooth', -12.3, 6, -5.6, 12.3, 6.4, 7);
      k.span('glass', -12, 6.3, -7, 12, 6.36, -5.6);
      for (let x = -10; x <= 10.01; x += 4) k.span('concrete', x - 0.15, 5.6, -7, x + 0.15, 6.4, -5.6);
      const S = [];
      const plinth = (x, z, info) => { k.box('concreteSmooth', 1.0, 0.9, 1.0, x, 0, z); S.push([x, z, info]); return 0.9; };
      const mk = (x, z, info, fn) => {
        const before = k.root.children.length;
        const y = plinth(x, z, info);
        fn(x, y, z);
        const g = new THREE.Group();
        const kids = k.root.children.slice(before);
        for (const c of kids) { k.root.remove(c); g.add(c); }
        g.userData.info = info;
        k.root.add(g);
      };
      mk(-7.5, -3.2, { name: 'Бетон у дощатій опалубці', key: 'concrete' }, (x, y, z) => k.box('concrete', 0.8, 0.8, 0.8, x, y, z));
      mk(-2.5, -3.2, { name: 'Шліфований травертин', key: 'travertine' }, (x, y, z) => { k.box('travertine', 0.9, 0.35, 0.6, x, y, z); k.box('travertine', 0.6, 0.35, 0.6, x + 0.1, y + 0.35, z, { ry: 0.3 }); });
      mk(2.5, -3.2, { name: 'Дуб радіального розпилу', key: 'oak' }, (x, y, z) => { for (let i = 0; i < 7; i++) k.box('oak', 0.85, 0.07, 0.16, x, y + i * 0.07, z + (i % 2 ? 0.2 : -0.2), { ry: i % 2 ? 0 : Math.PI / 2 }); });
      mk(7.5, -3.2, { name: 'Воронована сталь', key: 'steel' }, (x, y, z) => { const m = k.box('steel', 0.8, 1.5, 0.05, x, y, z); m.rotation.x = -0.12; m.position.z += 0.1; });
      mk(-5, 1.6, { name: 'Тераццо', key: 'terrazzo' }, (x, y, z) => k.sphere('terrazzo', 0.42, x, y + 0.42, z, { seg: 48 }));
      mk(0, 1.6, { name: 'Низькозалізисте скло', key: 'glass' }, (x, y, z) => { k.box('glass', 0.7, 0.7, 0.7, x, y, z); k.box('glass', 0.5, 0.5, 0.5, x, y + 0.7, z, { ry: 0.6 }); });
      mk(5, 1.6, { name: 'Кортен-сталь', key: 'corten' }, (x, y, z) => { const g = new THREE.CylinderGeometry(0.62, 0.62, 0.05, 48); g.rotateX(Math.PI / 2); g.translate(x, y + 0.62, z); worldUV(g, 1.4); k.mesh(g, k.M.corten); });
      mk(9.6, 1.6, { name: 'Обпалений кедр', key: 'charred' }, (x, y, z) => { k.box('charred', 0.3, 1.9, 0.3, x - 0.18, y, z); k.box('charred', 0.3, 1.4, 0.3, x + 0.18, y, z + 0.1); });
      k.box('plaster', 3, 4.4, 0.3, -9, 0, -6.85);
      place(k, 'monolith', -10.6, 4.8, 0, { h: 2.6, w: 0.9, mat: 'concrete' });
    },
  },
};
