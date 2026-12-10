// Shared PBR material library. Built lazily once per session.
import * as THREE from 'three';
import * as T from './textures.js';

// Catalogue used by the UI (studio swatches, material section).
export const MATERIALS = {
  concrete: { name: 'Бетон у дощатій опалубці', swatch: '#85827c', tile: 2.4 },
  concreteSmooth: { name: 'Гладкий бетон', swatch: '#9a978f', tile: 3 },
  concreteDark: { name: 'Пігментований бетон', swatch: '#4a4844', tile: 2.4 },
  plaster: { name: 'Вапняна штукатурка', swatch: '#d6d2ca', tile: 2 },
  oak: { name: 'Дуб', swatch: '#7a5c40', tile: 2 },
  hinoki: { name: 'Хінокі', swatch: '#b59a75', tile: 2 },
  charred: { name: 'Обпалений кедр', swatch: '#252321', tile: 2 },
  travertine: { name: 'Шліфований травертин', swatch: '#c6baa6', tile: 1.6 },
  terrazzo: { name: 'Тераццо', swatch: '#b2b0aa', tile: 1.2 },
  steel: { name: 'Воронована сталь', swatch: '#262626', tile: 1.5 },
  corten: { name: 'Кортен-сталь', swatch: '#603e2c', tile: 2 },
  glass: { name: 'Низькозалізисте скло', swatch: '#1b2226', tile: 1 },
  water: { name: 'Вода', swatch: '#10171a', tile: 6 },
  gravel: { name: 'Базальтовий гравій', swatch: '#46443f', tile: 1.5 },
  raked: { name: 'Прочесаний гравій', swatch: '#96938c', tile: 2.5 },
  earth: { name: 'Луг', swatch: '#3a3c34', tile: 6 },
  fabric: { name: 'Букле', swatch: '#2e2d2b', tile: 1 },
  fabricLight: { name: 'Льон', swatch: '#b8b2a8', tile: 1 },
  leaf: { name: 'Листя', swatch: '#3b4134', tile: 1 },
  bark: { name: 'Кора', swatch: '#2a2724', tile: 1 },
  shoji: { name: 'Папір сьодзі', swatch: '#ebe7dd', tile: 1.6 },
  lamp: { name: 'Тепле світло', swatch: '#ffd7a0', tile: 1 },
  black: { name: 'Матовий чорний', swatch: '#111111', tile: 1 },
  white: { name: 'Матовий білий', swatch: '#e8e6e1', tile: 1 },
  tower: { name: 'Фасад вежі', swatch: '#151515', tile: 12 },
  grass: { name: 'Газон', swatch: '#4a5638', tile: 3 },
  pavers: { name: 'Кам’яна плитка', swatch: '#8e8b84', tile: 2.4 },
  paint: { name: 'Графітова фарба', swatch: '#1d1e20', tile: 1 },
  straw: { name: 'Суха трава', swatch: '#a39674', tile: 1 },
  bloom: { name: 'Квіти', swatch: '#b89a8e', tile: 1 },
};

// Materials a person can assign in the studio.
export const WALL_MATS = ['concrete', 'concreteSmooth', 'concreteDark', 'plaster', 'charred', 'oak', 'travertine', 'steel', 'corten'];
export const FLOOR_MATS = ['oak', 'concreteSmooth', 'travertine', 'terrazzo', 'hinoki', 'concreteDark', 'gravel', 'earth'];
export const ITEM_MATS = ['fabric', 'fabricLight', 'oak', 'travertine', 'steel', 'concrete', 'white', 'black', 'terrazzo'];

let LIB = null;

function std(o) { return new THREE.MeshStandardMaterial(o); }

export function getMaterials() {
  if (LIB) return LIB;
  const L = {};
  const defs = {};
  const tx = (key, synth, extra = {}) => { defs[key] = () => { const t = T.toTextures(synth()); return std({ map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(0.7, 0.7), ...extra }); }; };
  tx('concrete', () => T.concrete({ seed: 1 }));
  tx('concreteSmooth', () => T.concrete({ seed: 21, base: [150, 147, 140], boards: false, ties: true, stains: 0.25 }), { normalScale: new THREE.Vector2(0.35, 0.35) });
  tx('concreteDark', () => T.concrete({ seed: 31, base: [78, 76, 72], boards: true, ties: false, stains: 0.6 }));
  tx('plaster', () => T.plaster({}));
  tx('oak', () => T.timber({ seed: 3 }));
  tx('hinoki', () => T.timber({ seed: 4, base: [188, 160, 122], contrast: 0.6 }));
  tx('charred', () => T.timber({ seed: 5, base: [40, 37, 34], charred: true, planks: 12 }));
  tx('travertine', () => T.travertine({}));
  tx('terrazzo', () => T.terrazzo({}), { normalScale: new THREE.Vector2(0.1, 0.1) });
  tx('steel', () => T.steel({ base: [62, 62, 61] }), { metalness: 0.55, normalScale: new THREE.Vector2(0.2, 0.2) });
  tx('corten', () => T.corten({}));
  tx('gravel', () => T.gravel({}));
  tx('raked', () => T.raked({}));
  tx('earth', () => T.earth({}));
  tx('fabric', () => T.fabric({}));
  tx('fabricLight', () => T.fabric({ seed: 15, base: [184, 178, 168] }));
  tx('shoji', () => T.shoji({}));
  tx('grass', () => T.grass({}));
  tx('pavers', () => T.pavers({}));
  defs.paint = () => std({ color: 0x3a3c40, roughness: 0.25, metalness: 0.5, envMapIntensity: 1.5 });
  defs.straw = () => std({ color: 0xa69a78, roughness: 0.9 });
  defs.bloom = () => std({ color: 0xb8988c, roughness: 0.85 });
  defs.glass = () => { const m = std({ color: 0x0c1214, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.42, envMapIntensity: 1.8, depthWrite: false }); m.userData.glass = true; return m; };
  defs.water = () => std({ color: 0x0a1012, roughness: 0.03, metalness: 0.2, normalMap: T.waterNormal({}), normalScale: new THREE.Vector2(0.25, 0.25), envMapIntensity: 1.6 });
  defs.leaf = () => std({ color: 0x353b2e, roughness: 0.92 });
  defs.bark = () => std({ color: 0x2a2724, roughness: 0.95 });
  defs.lamp = () => { const m = std({ color: 0xfff0dc, emissive: 0xffc98a, emissiveIntensity: 3, roughness: 0.6 }); m.userData.emissive = true; return m; };
  defs.black = () => std({ color: 0x121212, roughness: 0.6, metalness: 0.2 });
  defs.white = () => std({ color: 0xe6e3dd, roughness: 0.85 });
  defs.tower = () => { const tw = T.towerWindows({}); tw.repeat.set(1, 0.21); const m = std({ color: 0x181818, roughness: 0.35, metalness: 0.4, emissiveMap: tw, emissive: 0xffffff, emissiveIntensity: 1.4, map: tw }); m.userData.emissive = true; return m; };
  for (const key of Object.keys(defs)) {
    let cached = null;
    Object.defineProperty(L, key, {
      enumerable: true,
      get() {
        if (!cached) { cached = defs[key](); cached.name = key; cached.userData.tile = MATERIALS[key]?.tile ?? 1; }
        return cached;
      },
    });
  }
  LIB = L;
  return L;
}

// Neutral override materials for clay / line / x-ray study modes.
let MODES = null;
export function getModeMaterials() {
  if (MODES) return MODES;
  MODES = {
    clay: std({ color: 0xbcb9b2, roughness: 0.9 }),
    clayGlass: std({ color: 0x9aa0a2, roughness: 0.1, transparent: true, opacity: 0.25, depthWrite: false }),
    ink: new THREE.MeshBasicMaterial({ color: 0x0b0b0b, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    ghost: new THREE.MeshBasicMaterial({ color: 0xbfbcb5, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide }),
    line: new THREE.LineBasicMaterial({ color: 0xd9d6cf }),
    lineGhost: new THREE.LineBasicMaterial({ color: 0xd9d6cf, transparent: true, opacity: 0.55, depthWrite: false }),
  };
  return MODES;
}

// Planar UVs from local positions, chosen per face by the dominant normal axis,
// scaled so one texture tile spans `tile` metres in the world.
export function worldUV(geo, tile = 1) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  if (!n) geo.computeVertexNormals();
  const nn = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = x; v = z; }
    else if (ax >= az) { u = z; v = y; }
    else { u = x; v = y; }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
