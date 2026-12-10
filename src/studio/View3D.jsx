import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Stage } from '../three/stage.js';
import { getMaterials, worldUV } from '../three/materials.js';
import { setTextureSize } from '../three/textures.js';
import { buildPlan3D } from '../three/planTo3d.js';
import { get, set, useStudio, beginEdit, liveEdit, endEdit, placeItem, placeSet, placeDesign } from './store.js';
import { planBounds } from './plan.js';

export const CAMS = ['Iso', 'Top', 'Front', 'Eye'];

export function camFor(name, plan, aspect = 1.4) {
  const b = planBounds(plan);
  const cx = (b.x0 + b.x1) / 2, cz = (b.y0 + b.y1) / 2;
  const R = Math.max(6, Math.hypot(b.x1 - b.x0, b.y1 - b.y0) * 0.5) / Math.min(1, aspect / 1.3);
  const h = plan.wallH || 3;
  if (name === 'Top') return { pos: [cx, R * 2.4, cz + 0.01], target: [cx, 0, cz], fov: 40 };
  if (name === 'Front') return { pos: [cx, h * 0.7, cz + R * 2.3], target: [cx, h * 0.45, cz], fov: 36 };
  if (name === 'Eye') return { pos: [cx + R * 0.25, 1.6, cz + R * 0.35], target: [cx - R * 0.3, 1.3, cz - R * 0.4], fov: 60 };
  return { pos: [cx + R * 1.25, R * 1.15, cz + R * 1.45], target: [cx, 0.6, cz], fov: 36 };
}

export default function View3D() {
  const wrap = useRef(null), cv = useRef(null), st = useRef(null), prog = useRef(null);
  const plan = useStudio(s => s.plan);
  const sel = useStudio(s => s.sel);
  const hour = useStudio(s => s.hour);
  const mode = useStudio(s => s.mode);
  const cut = useStudio(s => s.cut);
  const fitToken = useStudio(s => s.fitToken);
  const helper = useRef(null);
  const groundRef = useRef(null);

  useEffect(() => {
    setTextureSize(512);
    const s = st.current = new Stage(cv.current, {});
    const M = getMaterials();
    s.setSky({ top: [0.03, 0.033, 0.036], horizon: [0.3, 0.29, 0.28], bottom: [0.03, 0.03, 0.03] });
    s.skyIntensity = 1.4; s.sunIntensity = 3.2; s.envIntensity = 0.45;
    s.setFog(0.006);
    const ground = groundRef.current = new THREE.Mesh(worldUV(new THREE.CircleGeometry(160, 64).rotateX(-Math.PI / 2).translate(0, -0.05, 0), 3), M[get().plan.site || 'grass']);
    ground.receiveShadow = true; ground.userData.system = true;
    s.scene.add(ground);
    s.controls.maxPolarAngle = 1.53; s.controls.minDistance = 1; s.controls.maxDistance = 200;
    s.listeners.add((x) => { if (prog.current) prog.current.textContent = x.samples ? `Уточнення ${x.samples}/${x.opts.maxSamples}` : 'Наживо'; });
    s.start();
    window.__studioStage = s;
    const onCam = (e) => { const c = camFor(e.detail, get().plan, s.camera.aspect); s.tweenView(c.pos, c.target, c.fov, 900); };
    window.addEventListener('studio:cam', onCam);
    return () => { window.removeEventListener('studio:cam', onCam); window.__studioStage = null; s.dispose(); };
  }, []);

  // rebuild the model whenever the plan changes (once per frame)
  useEffect(() => {
    const s = st.current;
    if (!s) return;
    const id = requestAnimationFrame(() => {
      const M = getMaterials();
      if (groundRef.current) groundRef.current.material = M[plan.site || 'grass'] || M.grass;
      const grp = buildPlan3D(plan, M);
      s.setContent(grp);
      const b = planBounds(plan);
      const c = new THREE.Vector3((b.x0 + b.x1) / 2, 1.5, (b.y0 + b.y1) / 2);
      s.setFocus(c, Math.max(8, Math.hypot(b.x1 - b.x0, b.y1 - b.y0) * 0.6 + 3));
      drawSel();
    });
    return () => cancelAnimationFrame(id);
  }, [plan]);

  useEffect(() => { const s = st.current; if (!s) return; s.resize(); const c = camFor('Iso', get().plan, s.camera.aspect); s.setView(c.pos, c.target, c.fov); }, [fitToken]);
  useEffect(() => { st.current?.setSun(hour, 0); }, [hour]);
  useEffect(() => { st.current?.setMode(mode); }, [mode]);
  useEffect(() => { st.current?.setSection(cut ? 1.2 : null); }, [cut]);
  useEffect(() => { drawSel(); }, [sel]);

  function drawSel() {
    const s = st.current;
    if (!s) return;
    if (helper.current) { s.scene.remove(helper.current); helper.current.geometry.dispose(); helper.current = null; }
    const cur = get().sel;
    if (!cur) { s.touch(); return; }
    const box = new THREE.Box3();
    s.content.updateMatrixWorld(true);
    s.content.traverse(o => { if (o.isMesh && o.userData.ref?.id === cur.id) box.expandByObject(o); });
    if (box.isEmpty()) { s.touch(); return; }
    box.expandByScalar(0.03);
    const h = new THREE.Box3Helper(box, 0xffffff);
    h.userData.system = true;
    s.scene.add(h);
    helper.current = h;
    s.touch();
  }

  // pointer: tap selects, dragging a selected object moves it on the ground
  const g = useRef(null);
  const down = (e) => {
    const s = st.current;
    g.current = { x: e.clientX, y: e.clientY, moved: false };
    const cur = get().sel;
    if (cur?.kind === 'item' && e.isPrimary) {
      const hit = s.pick(e.clientX, e.clientY, o => o.userData.ref);
      if (hit && hit.object.userData.ref.id === cur.id) {
        const it = get().plan.items.find(i => i.id === cur.id);
        const p = s.rayGround(e.clientX, e.clientY);
        if (it && p) { s.controls.enabled = false; g.current.drag = { id: it.id, ox: it.x - p.x, oz: it.y - p.z }; cv.current.setPointerCapture(e.pointerId); }
      }
    }
  };
  const move = (e) => {
    const G = g.current;
    if (!G) return;
    if (Math.hypot(e.clientX - G.x, e.clientY - G.y) > 5) G.moved = true;
    if (G.drag && G.moved) {
      if (!G.began) { beginEdit(); G.began = true; }
      const p = st.current.rayGround(e.clientX, e.clientY);
      if (!p) return;
      const S = get();
      const sn = (v) => (S.snap ? Math.round(v / S.grid) * S.grid : v);
      liveEdit(pl => { const it = pl.items.find(i => i.id === G.drag.id); if (it) { it.x = sn(p.x + G.drag.ox); it.y = sn(p.z + G.drag.oz); } });
    }
  };
  const up = (e) => {
    const G = g.current;
    g.current = null;
    const s = st.current;
    if (!G || !s) return;
    s.controls.enabled = true;
    if (G.began) { endEdit(); return; }
    if (!G.moved) {
      const S = get();
      if (S.tool === 'item' || S.tool === 'set' || S.tool === 'design') {
        const p = s.rayGround(e.clientX, e.clientY);
        if (p) {
          const sn = (v) => (S.snap ? Math.round(v / S.grid) * S.grid : v);
          if (S.tool === 'item') placeItem(S.itemType, sn(p.x), sn(p.z)); else if (S.tool === 'set') placeSet(S.setKey, sn(p.x), sn(p.z)); else placeDesign(S.designKey, sn(p.x), sn(p.z));
        }
        return;
      }
      const hit = s.pick(e.clientX, e.clientY, o => o.userData.ref);
      const ref = hit?.object.userData.ref;
      set({ sel: ref ? { kind: ref.kind, id: ref.id } : null, tab: 'inspect' });
    }
  };

  return (
    <div className="v3d" ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <canvas ref={cv} aria-label="3D-модель плану. Тягніть, щоб обертати, коліщатко або щипок — масштаб; торкніться об'єкта, щоб вибрати, і перетягніть, щоб перемістити." />
      <span className="v3d-prog tech" ref={prog}>Наживо</span>
    </div>
  );
}
