// Procedural, tileable material textures drawn on canvas.
// Everything is generated at runtime, so the app ships no texture files.
import * as THREE from 'three';

let SIZE = 512;
export function setTextureSize(n) { SIZE = n; }

function rng(seed) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// Tileable value noise: lattice of period p, sampled in [0,1) uv space.
function makeNoise(seed) {
  const r = rng(seed);
  const N = 256;
  const lat = new Float32Array(N * N);
  for (let i = 0; i < lat.length; i++) lat[i] = r();
  return (u, v, p) => {
    const x = u * p, y = v * p;
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    const x0 = ((xi % p) + p) % p, y0 = ((yi % p) + p) % p;
    const x1 = (x0 + 1) % p, y1 = (y0 + 1) % p;
    const a = lat[(y0 & 255) * N + (x0 & 255)], b = lat[(y0 & 255) * N + (x1 & 255)];
    const c = lat[(y1 & 255) * N + (x0 & 255)], d = lat[(y1 & 255) * N + (x1 & 255)];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}

function fbm(noise, u, v, p, oct = 4) {
  let s = 0, a = 0.5, t = 0;
  for (let o = 0; o < oct; o++) { s += noise(u, v, p) * a; t += a; a *= 0.5; p *= 2; }
  return s / t;
}

function canvas(w = SIZE, h = SIZE) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// Build color + normal + roughness canvases from a per-pixel function.
// fn(u, v) -> [r, g, b, height, rough]
function synth(fn, { normal = 1.5, w = SIZE, h = SIZE } = {}) {
  const cc = canvas(w, h), nc = canvas(w, h), rc = canvas(w, h);
  const cx = cc.getContext('2d'), nx = nc.getContext('2d'), rx = rc.getContext('2d');
  const ci = cx.createImageData(w, h), ni = nx.createImageData(w, h), ri = rx.createImageData(w, h);
  const H = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = fn(x / w, y / h);
      const i = (y * w + x), j = i * 4;
      ci.data[j] = o[0]; ci.data[j + 1] = o[1]; ci.data[j + 2] = o[2]; ci.data[j + 3] = 255;
      H[i] = o[3];
      const r = Math.max(0, Math.min(255, o[4] * 255));
      ri.data[j] = r; ri.data[j + 1] = r; ri.data[j + 2] = r; ri.data[j + 3] = 255;
    }
  }
  const k = normal * (w / 512);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = H[y * w + ((x - 1 + w) % w)], r = H[y * w + ((x + 1) % w)];
      const t = H[((y - 1 + h) % h) * w + x], b = H[((y + 1) % h) * w + x];
      let dx = (l - r) * k, dy = (t - b) * k, dz = 1;
      const len = Math.hypot(dx, dy, dz);
      dx /= len; dy /= len; dz /= len;
      const j = (y * w + x) * 4;
      ni.data[j] = (dx * 0.5 + 0.5) * 255;
      ni.data[j + 1] = (dy * 0.5 + 0.5) * 255;
      ni.data[j + 2] = (dz * 0.5 + 0.5) * 255;
      ni.data[j + 3] = 255;
    }
  }
  cx.putImageData(ci, 0, 0); nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
  return { color: cc, normal: nc, rough: rc };
}

function tex(c, colorSpace) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function toTextures(s) {
  return { map: tex(s.color, true), normalMap: tex(s.normal), roughnessMap: tex(s.rough) };
}

const clamp = (v, a = 0, b = 255) => (v < a ? a : v > b ? b : v);
const mixc = (c, k) => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)];

// Board-formed / smooth concrete. Tile represents 2.4 m.
export function concrete({ seed = 1, base = [132, 129, 123], boards = true, ties = true, stains = 0.5, rough = 0.92 } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 7), n3 = makeNoise(seed + 13);
  const r = rng(seed + 3);
  const nb = 16; // boards per tile (0.15 m)
  const boardTone = Array.from({ length: nb }, () => 0.93 + r() * 0.12);
  const boardOff = Array.from({ length: nb }, () => r());
  return synth((u, v) => {
    let h = fbm(n1, u, v, 8, 5) * 0.6;
    let k = 0.86 + fbm(n2, u, v, 4, 4) * 0.26;
    const pore = n3(u, v, 128);
    if (pore > 0.91) { h -= (pore - 0.91) * 3; k *= 0.88; }
    if (boards) {
      const bi = Math.floor(v * nb), bv = v * nb - bi;
      k *= boardTone[bi];
      const grain = n2(((u + boardOff[bi]) % 1), v, 6) * 0.5 + n3(((u * 1 + boardOff[bi]) % 1), (v * 24) % 1, 64) * 0.5;
      h += (grain - 0.5) * 0.35;
      k *= 0.97 + grain * 0.06;
      const seam = Math.min(bv, 1 - bv);
      if (seam < 0.05) { h -= (0.05 - seam) * 14; k *= 0.9; }
    }
    if (ties) {
      const tu = (u * 4) % 1, tv = (v * 2 + 0.25) % 1;
      const d = Math.hypot((tu - 0.5) * 1.0, (tv - 0.5) * 0.5);
      if (d < 0.035) { h -= (0.035 - d) * 30; k *= 0.55 + d * 6; }
    }
    if (stains) {
      const s = fbm(n3, u * 1, v * 0.25, 6, 3);
      if (s > 0.55) k *= 1 - (s - 0.55) * stains * 0.9;
    }
    const c = mixc(base, k);
    return [c[0], c[1], c[2], h, rough - (k - 1) * 0.3];
  }, { normal: 1.5 });
}

export function plaster({ seed = 2, base = [214, 210, 202] } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 4);
  return synth((u, v) => {
    const h = fbm(n1, u, v, 16, 4);
    const k = 0.95 + fbm(n2, u, v, 4, 3) * 0.08;
    const c = mixc(base, k + (h - 0.5) * 0.04);
    return [c[0], c[1], c[2], h * 0.4, 0.94];
  }, { normal: 1.2 });
}

// Wood planks running along u. Tile = 2 m x 2 m, 10 planks.
export function timber({ seed = 3, base = [122, 92, 64], planks = 10, charred = false, contrast = 1 } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 9);
  const r = rng(seed + 1);
  const tone = Array.from({ length: planks }, () => 0.86 + r() * 0.24);
  const off = Array.from({ length: planks }, () => r());
  return synth((u, v) => {
    const pi = Math.floor(v * planks), pv = v * planks - pi;
    const uu = (u + off[pi]) % 1;
    const g = n1(uu, (v * 3) % 1, 4) * 0.5 + n2(uu, (v * 40) % 1, 2) * 0.35 + n1(uu, (v * 90) % 1, 64) * 0.15;
    let k = tone[pi] * (0.82 + g * 0.36 * contrast);
    let h = g * 0.6;
    const seam = Math.min(pv, 1 - pv);
    if (seam < 0.03) { h -= 0.6; k *= 0.6; }
    if (charred) {
      const cr = n2(uu * 1, v, 24);
      const crack = Math.abs(n1(uu, (v * 2) % 1, 32) - 0.5);
      h += cr * 0.8;
      if (crack < 0.03) { h -= 0.8; k *= 0.5; }
    }
    const c = mixc(base, k);
    return [c[0], c[1], c[2], h, charred ? 0.8 + g * 0.15 : 0.62 + g * 0.2];
  }, { normal: charred ? 3 : 1.4 });
}

export function travertine({ seed = 4, base = [198, 186, 166] } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 2), n3 = makeNoise(seed + 5);
  return synth((u, v) => {
    const bands = fbm(n1, u * 0.2 % 1, v, 12, 4);
    const vein = Math.abs(Math.sin((v * 22 + fbm(n2, u, v, 4, 3) * 6) * Math.PI));
    let k = 0.9 + bands * 0.18 - (vein < 0.12 ? (0.12 - vein) * 1.4 : 0);
    let h = 0.5;
    const pore = n3(u, (v * 3) % 1, 64);
    if (pore > 0.88) { k *= 0.9; h -= (pore - 0.88) * 2; }
    const c = mixc(base, k);
    return [c[0], c[1] * 0.995, c[2] * 0.985, h, 0.55 + bands * 0.1];
  }, { normal: 1.6 });
}

export function terrazzo({ seed = 5, base = [178, 176, 170] } = {}) {
  const n1 = makeNoise(seed);
  const s = synth((u, v) => {
    const c = mixc(base, 0.94 + n1(u, v, 16) * 0.1);
    return [c[0], c[1], c[2], 0.5, 0.35];
  }, { normal: 0.2 });
  const r = rng(seed);
  const x = s.color.getContext('2d');
  const W = s.color.width;
  for (let i = 0; i < 900; i++) {
    const t = r();
    const col = t < 0.45 ? '#282828' : t < 0.75 ? '#ebe8e2' : t < 0.9 ? '#74706a' : '#968068';
    const cx = r() * W, cy = r() * W, rad = (0.003 + r() ** 3 * 0.026) * W;
    const sides = 4 + (r() * 4 | 0), a0 = r() * 6.28;
    for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) {
      if (cx + ox < -rad * 2 || cx + ox > W + rad * 2 || cy + oy < -rad * 2 || cy + oy > W + rad * 2) continue;
      x.beginPath();
      for (let k = 0; k < sides; k++) {
        const a = a0 + (k / sides) * 6.28, rr = rad * (0.6 + r() * 0.5);
        const px = cx + ox + Math.cos(a) * rr, py = cy + oy + Math.sin(a) * rr * 0.8;
        k ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.closePath(); x.fillStyle = col; x.fill();
    }
  }
  return s;
}

export function steel({ seed = 6, base = [38, 38, 38] } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 1);
  return synth((u, v) => {
    const b = n1(u, (v * 60) % 1, 4) * 0.6 + n2(u, v, 8) * 0.4;
    const c = mixc(base, 0.85 + b * 0.3);
    return [c[0], c[1], c[2], b * 0.2, 0.38 + b * 0.18];
  }, { normal: 0.6 });
}

export function corten({ seed = 7, base = [96, 62, 44] } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 3);
  return synth((u, v) => {
    const f = fbm(n1, u, v, 8, 5), g = fbm(n2, u, v * 0.3 % 1, 12, 3);
    const c = mixc([base[0] * (0.8 + g * 0.4), base[1] * (0.85 + f * 0.3), base[2]], 0.8 + f * 0.4);
    return [c[0], c[1], c[2], f, 0.85];
  }, { normal: 2 });
}

export function gravel({ seed = 8, base = [70, 68, 64], scale = 96 } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 6);
  return synth((u, v) => {
    const a = n1(u, v, scale), b = n2(u, v, scale * 2);
    const h = Math.max(a, b * 0.9);
    const c = mixc(base, 0.7 + h * 0.6 + n1(u, v, 8) * 0.15);
    return [c[0], c[1], c[2], h, 0.95];
  }, { normal: 3 });
}

export function raked({ seed = 9, base = [150, 147, 140], lines = 40 } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 2);
  return synth((u, v) => {
    const s = Math.sin(v * lines * Math.PI * 2) * 0.5 + 0.5;
    const g = n2(u, v, 128);
    const h = s * 0.8 + g * 0.3;
    const c = mixc(base, 0.78 + s * 0.24 + g * 0.1 + n1(u, v, 8) * 0.06);
    return [c[0], c[1], c[2], h, 0.96];
  }, { normal: 2.5 });
}

export function earth({ seed = 10, base = [58, 60, 52] } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 3);
  return synth((u, v) => {
    const f = fbm(n1, u, v, 8, 5), g = n2(u, v, 96);
    const c = mixc(base, 0.7 + f * 0.5 + g * 0.15);
    return [c[0], c[1], c[2], f * 0.6 + g * 0.4, 0.97];
  }, { normal: 2 });
}

export function fabric({ seed = 11, base = [46, 45, 43] } = {}) {
  const n1 = makeNoise(seed);
  return synth((u, v) => {
    const w = (Math.sin(u * 512 * Math.PI) * Math.sin(v * 512 * Math.PI)) * 0.5 + 0.5;
    const c = mixc(base, 0.9 + w * 0.1 + n1(u, v, 8) * 0.08);
    return [c[0], c[1], c[2], w * 0.3, 0.97];
  }, { normal: 0.8 });
}

export function shoji({ seed = 12 } = {}) {
  const n1 = makeNoise(seed);
  return synth((u, v) => {
    const gu = (u * 4) % 1, gv = (v * 6) % 1;
    const bar = gu < 0.04 || gu > 0.96 || gv < 0.04 || gv > 0.96;
    const k = 0.92 + n1(u, v, 32) * 0.08;
    const c = bar ? [150, 120, 88] : mixc([236, 232, 222], k);
    return [c[0], c[1], c[2], bar ? 0.8 : 0.3, 0.9];
  }, { normal: 1 });
}

// City tower facade with random lit windows, used as emissive map.
export function towerWindows({ seed = 13, cols = 8, rows = 16, lit = 0.28 } = {}) {
  const r = rng(seed);
  const c = canvas(256, 512), x = c.getContext('2d');
  x.fillStyle = '#121212'; x.fillRect(0, 0, 256, 512);
  const cw = 256 / cols, rh = 512 / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const on = r() < lit;
    const t = 0.5 + r() * 0.5;
    x.fillStyle = on ? `rgb(${255 * t | 0},${214 * t | 0},${160 * t | 0})` : `rgb(${(v => `${v},${v},${v + 2}`)(20 + r() * 14 | 0)})`;
    x.fillRect(i * cw + 2, j * rh + 3, cw - 4, rh - 7);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function waterNormal({ seed = 14 } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 1);
  const s = synth((u, v) => {
    const h = fbm(n1, u, v, 6, 4) * 0.7 + n2(u, (v * 3) % 1, 12) * 0.3;
    return [20, 24, 26, h, 0.05];
  }, { normal: 1.4 });
  const t = new THREE.CanvasTexture(s.normal);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Lawn: fine blade speckle over soft patches. Tile 3 m.
export function grass({ seed = 16, base = [74, 88, 56] } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 2), n3 = makeNoise(seed + 5);
  return synth((u, v) => {
    const patch = fbm(n1, u, v, 6, 4);
    const blade = n2(u, (v * 4) % 1, 160) * 0.6 + n3(u, v, 256) * 0.4;
    const k = 0.72 + patch * 0.4 + (blade - 0.5) * 0.35;
    const c = mixc([base[0] * (0.95 + patch * 0.15), base[1], base[2] * (0.9 + blade * 0.2)], k);
    return [c[0], c[1], c[2], blade, 0.95];
  }, { normal: 2.2 });
}

// Large-format pavers, 600 x 600 joints. Tile 2.4 m = 4 x 4 slabs.
export function pavers({ seed = 17, base = [142, 139, 132] } = {}) {
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 3);
  const r = rng(seed);
  const tone = Array.from({ length: 16 }, () => 0.9 + r() * 0.16);
  return synth((u, v) => {
    const i = Math.floor(u * 4), j = Math.floor(v * 4);
    const fu = u * 4 - i, fv = v * 4 - j;
    const joint = Math.min(fu, 1 - fu, fv, 1 - fv) < 0.012;
    const k = joint ? 0.45 : tone[j * 4 + i] * (0.92 + fbm(n1, u, v, 16, 3) * 0.14);
    const pore = n2(u, v, 128);
    const c = mixc(base, k * (pore > 0.9 ? 0.9 : 1));
    return [c[0], c[1], c[2], joint ? 0 : 0.6, joint ? 0.98 : 0.85];
  }, { normal: 2.4 });
}
