// Offline still renderer driven by Playwright (dev only, not shipped).
import { Stage } from './three/stage.js';
import { setTextureSize } from './three/textures.js';
import { loadProject } from './three/setup.js';
import { SCENES } from './three/projects.js';

setTextureSize(1024);
let stage = null, current = null;

window.renderShot = (slug, shot, samples = 96, override) => {
  const def = SCENES[slug];
  const [camIdx, w, h] = override?.size || def.shots[shot];
  const wrap = document.getElementById('wrap');
  wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
  if (!stage) {
    stage = new Stage(document.getElementById('c'), { dpr: 1, controls: false, preserve: true, msaa: 0, shadowSize: 4096, skyShadowSize: 2048, maxSamples: 9999 });
  }
  stage.resize(w, h);
  if (current !== slug) { loadProject(stage, slug); current = slug; }
  const cam = override?.cam || def.cams[camIdx];
  if (override?.hour != null) stage.setSun(override.hour, def.sunRotate || 0);
  else stage.setSun(def.hour, def.sunRotate || 0);
  stage.setView(cam.pos, cam.target, cam.fov);
  if (stage.onFrame) stage.onFrame();
  stage.camera.lookAt(...cam.target);
  return stage.renderStill(samples, 'image/webp', 0.84);
};
window.harnessReady = true;

// Material swatch: one block of the material under raking light.
import * as THREE from 'three';
import { getMaterials } from './three/materials.js';
import { makeKit } from './three/kit.js';
window.renderSwatch = (key, samples = 64, size = 1000) => {
  const wrap = document.getElementById('wrap');
  wrap.style.width = size + 'px'; wrap.style.height = size + 'px';
  if (!stage) stage = new Stage(document.getElementById('c'), { dpr: 1, controls: false, preserve: true, msaa: 0, shadowSize: 4096, skyShadowSize: 2048, maxSamples: 9999 });
  stage.resize(size, size);
  current = null;
  const M = getMaterials();
  const k = makeKit(M);
  k.box('concreteDark', 8, 0.2, 8, 0, -0.2, 0);
  k.box('concreteSmooth', 8, 4, 0.3, 0, -0.2, -2.2);
  if (key === 'glass') { k.box('travertine', 1.4, 0.2, 1.4, 0, 0, 0); k.box('glass', 1.0, 1.0, 1.0, 0, 0.2, 0); k.box('glass', 0.6, 0.6, 0.6, 0.1, 1.2, 0, { ry: 0.5 }); }
  else if (key === 'oak' || key === 'charred') { for (let i = 0; i < 9; i++) k.box(key, 1.3, 0.12, 0.24, 0, i * 0.12, (i % 2 ? 0.16 : -0.16), { ry: i % 2 ? 0 : 0.0 }); }
  else k.box(key, 1.2, 1.2, 1.2, 0, 0, 0);
  stage.setSky({ top: [0.01, 0.011, 0.013], horizon: [0.12, 0.115, 0.11], bottom: [0.02, 0.02, 0.02] });
  stage.skyIntensity = 0.8; stage.sunIntensity = 2.2; stage.envIntensity = 1.1; stage.grade.exposure = 0.95;
  stage.setFocus(new THREE.Vector3(0, 0.6, 0), 4);
  stage.setFog(0);
  stage.setSun(7.6, 12);
  stage.setContent(k.root);
  stage.onFrame = null;
  stage.setView([1.25, 1.55, 1.75], [0, 0.6, 0], 34);
  stage.camera.lookAt(0, 0.6, 0);
  return stage.renderStill(samples, 'image/webp', 0.86);
};

// Library preview tiles: one object, or a whole set, framed on a dark floor.
import { buildItem } from './three/furniture.js';
import { CATALOG, SETS, isSurface } from './studio/catalog.js';
window.renderThumb = (kind, key, samples = 20, size = 256) => {
  const wrap = document.getElementById('wrap');
  wrap.style.width = size + 'px'; wrap.style.height = size + 'px';
  if (!stage) stage = new Stage(document.getElementById('c'), { dpr: 1, controls: false, preserve: true, msaa: 0, shadowSize: 2048, skyShadowSize: 1024, maxSamples: 9999 });
  stage.resize(size, size);
  current = null;
  const M = getMaterials();
  const root = new THREE.Group();
  const add = (type, x, z, rot, over = {}) => { const g = buildItem(M, { type, ...over }); g.position.set(x, 0, z); g.rotation.y = -rot * Math.PI / 180; root.add(g); };
  if (kind === 'set') for (const [t, dx, dy, rot = 0, over = {}] of [...SETS[key].items].sort((a, b) => isSurface(b[0]) - isSurface(a[0]))) add(t, dx, dy, rot, over);
  else add(key, 0, 0, kind === 'obj' && ['car'].includes(key) ? 0 : 0);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const sph = box.getBoundingSphere(new THREE.Sphere());
  const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2).translate(0, -0.012, 0), new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 1 }));
  floor.receiveShadow = true;
  const content = new THREE.Group(); content.add(floor, root);
  stage.setSky({ top: [0.03, 0.032, 0.035], horizon: [0.2, 0.195, 0.19], bottom: [0.02, 0.02, 0.02] });
  stage.skyIntensity = 1.3; stage.sunIntensity = 3.0; stage.envIntensity = 0.6; stage.grade.exposure = 1.18; stage.grade.vignette = 0.25;
  stage.setFocus(sph.center.clone(), Math.max(1, sph.radius * 1.6));
  stage.setFog(0);
  stage.setSun(14.5, 30);
  stage.setContent(content);
  stage.onFrame = null;
  const flat = box.max.y - box.min.y < 0.2;
  const dir = new THREE.Vector3(1, kind === 'set' || flat ? 1.5 : 0.72, 1.25).normalize();
  const fov = 30, dist = sph.radius / Math.sin((fov / 2) * Math.PI / 180) * 0.98;
  const target = sph.center.clone(); if (!flat) target.y = Math.max(target.y * (box.max.y > 3 ? 1 : 0.9), 0.05);
  const pos = target.clone().addScaledVector(dir, dist);
  stage.setView(pos.toArray(), target.toArray(), fov);
  stage.camera.lookAt(target);
  return stage.renderStill(samples, 'image/webp', 0.82);
};
window.thumbKeys = () => ({ obj: Object.keys(CATALOG), set: Object.keys(SETS) });

// Room design plates: cutaway (back and left walls kept), seen from the front-right.
import { designPlan, ROOM_DESIGNS } from './studio/rooms.js';
import { buildPlan3D } from './three/planTo3d.js';
window.roomKeys = () => ROOM_DESIGNS.map(r => r.key);
window.renderRoom = (key, samples = 40, W = 1200, H = 900) => {
  const wrap = document.getElementById('wrap');
  wrap.style.width = W + 'px'; wrap.style.height = H + 'px';
  if (!stage) stage = new Stage(document.getElementById('c'), { dpr: 1, controls: false, preserve: true, msaa: 0, shadowSize: 4096, skyShadowSize: 2048, maxSamples: 9999 });
  stage.resize(W, H);
  current = null;
  const M = getMaterials();
  const plan = designPlan(key, 0, 0, { cutaway: true });
  const dz = ROOM_DESIGNS.find(r => r.key === key);
  // tall pieces standing against the removed walls would hide the room in the cutaway
  plan.items = plan.items.filter(it => {
    const near = it.x > dz.w / 2 - 0.75 || it.y > dz.d / 2 - 0.75;
    const tall = (it.h ?? 0) >= 1.2 || ['mirror', 'artwork', 'upper', 'hood'].includes(it.type);
    return !(near && tall);
  });
  const root = buildPlan3D(plan, M);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(300, 48).rotateX(-Math.PI / 2).translate(0, -0.06, 0), new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 1 }));
  floor.receiveShadow = true;
  const content = new THREE.Group(); content.add(floor, root);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const sph = box.getBoundingSphere(new THREE.Sphere());
  stage.setSky({ top: [0.05, 0.052, 0.056], horizon: [0.32, 0.31, 0.3], bottom: [0.03, 0.03, 0.03] });
  stage.skyIntensity = 1.45; stage.sunIntensity = 3.4; stage.envIntensity = 0.45; stage.grade.exposure = 1.18; stage.grade.vignette = 0.3;
  stage.setFocus(sph.center.clone(), sph.radius * 1.4);
  stage.setFog(0);
  stage.setSun(15.2, 40);
  stage.setContent(content);
  stage.onFrame = null;
  const dir = new THREE.Vector3(0.95, 1.12, 1.25).normalize();
  const fov = 30, dist = sph.radius / Math.sin((fov / 2) * Math.PI / 180) * 0.9;
  const target = sph.center.clone(); target.y = 0.7;
  const pos = target.clone().addScaledVector(dir, dist);
  stage.setView(pos.toArray(), target.toArray(), fov);
  stage.camera.lookAt(target);
  return stage.renderStill(samples, 'image/webp', 0.85);
};
