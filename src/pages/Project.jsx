import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import * as THREE from 'three';
import { Stage } from '../three/stage.js';
import { SCENES } from '../three/projects.js';
import { loadProject } from '../three/setup.js';
import { setTextureSize } from '../three/textures.js';
import { MATERIALS } from '../three/materials.js';
import { PROJECTS, projectBySlug, materialByKey } from '../data/content.js';
import { planSVG } from '../studio/planSvg.js';
import { fromSpec, TEMPLATE_SPECS } from '../studio/plan.js';
import { go, handoff, isTouch } from '../lib/hooks.js';

const MODES = [['render', 'Рендер'], ['clay', 'Глина'], ['line', 'Лінії'], ['xray', 'Рентген']];
// pull cameras back on portrait screens so the building stays in frame
const adapt = (c) => {
  const a = innerWidth / innerHeight;
  if (a >= 1 || SCENES_INTERIOR(c)) return c;
  const k = Math.min(1.9, Math.pow(1 / a, 0.55));
  return { ...c, pos: c.pos.map((v, i) => c.target[i] + (v - c.target[i]) * k) };
};
const SCENES_INTERIOR = (c) => c.inside;
const fmtHour = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;

export default function Project({ slug }) {
  const p = projectBySlug[slug];
  const def = SCENES[slug];
  const idx = PROJECTS.findIndex(x => x.slug === slug);
  const prev = PROJECTS[(idx + PROJECTS.length - 1) % PROJECTS.length];
  const next = PROJECTS[(idx + 1) % PROJECTS.length];
  const cv = useRef(null), stageRef = useRef(null), prog = useRef(null), maxY = useRef(10);
  const [cam, setCam] = useState(0);
  const [mode, setMode] = useState('render');
  const [hour, setHour] = useState(def.hour);
  const [cut, setCut] = useState(100);
  const [spin, setSpin] = useState(false);
  const [info, setInfo] = useState(false);
  const [pick, setPick] = useState(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState(true);
  const plan = useMemo(() => planSVG(fromSpec(TEMPLATE_SPECS[slug]), { W: 800, H: 600, pad: 34 }), [slug]);

  useEffect(() => {
    setTextureSize(512);
    let st;
    const t = setTimeout(() => {
      st = stageRef.current = new Stage(cv.current, {});
      loadProject(st, slug);
      st.content.updateMatrixWorld(true);
      const box = new THREE.Box3();
      const fc = new THREE.Vector3(...def.focus.slice(0, 3)), fr = def.focus[3] * 1.2;
      st.content.traverse(o => { if (o.isMesh && !o.userData.ground && o.geometry) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (b.getCenter(new THREE.Vector3()).distanceTo(fc) < fr && b.min.y > -20) box.union(b); } });
      maxY.current = Math.max(3, box.max.y);
      const c = adapt({ ...def.cams[0], inside: !!def.interior });
      const from = c.pos.map((v, i) => (i === 1 ? v + 6 : v * 1.35));
      st.setView(from, c.target, c.fov);
      st.tweenView(c.pos, c.target, c.fov, 2200);
      st.listeners.add((s) => { if (prog.current) prog.current.textContent = s.samples ? `Уточнення ${String(s.samples).padStart(3, '0')} / ${s.opts.maxSamples}` : 'Наживо'; });
      st.start();
      setReady(true);
    }, 60);
    return () => { clearTimeout(t); st?.dispose(); stageRef.current = null; };
  }, [slug]);

  useEffect(() => { const st = stageRef.current; if (st) st.setSun(hour, def.sunRotate || 0); }, [hour, ready]);
  useEffect(() => { stageRef.current?.setMode(mode); }, [mode, ready]);
  useEffect(() => { const st = stageRef.current; if (st) st.setSection(cut >= 100 ? null : 0.2 + (cut / 100) * maxY.current); }, [cut, ready]);
  useEffect(() => { const c = stageRef.current?.controls; if (c) { c.autoRotate = spin; c.autoRotateSpeed = 0.5; } }, [spin, ready]);
  useEffect(() => { const t = setTimeout(() => setHint(false), 4200); return () => clearTimeout(t); }, []);

  const toCam = (i) => { setCam(i); const c = adapt({ ...def.cams[i], inside: !!def.interior }); stageRef.current?.tweenView(c.pos, c.target, c.fov); };

  useEffect(() => {
    const key = (e) => {
      if (e.target.closest('input, textarea')) return;
      if (e.key === 'ArrowRight') go(`project-${next.slug}`);
      if (e.key === 'ArrowLeft') go(`project-${prev.slug}`);
      if (e.key === 'Escape') { if (info) setInfo(false); else go('labs'); }
      if (/^[1-4]$/.test(e.key)) toCam(+e.key - 1);
      if (e.key === 'i') setInfo(v => !v);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [info, slug]);

  // tap a material sample to read its data
  const down = useRef(null);
  const onDown = (e) => { down.current = [e.clientX, e.clientY]; setHint(false); };
  const onUp = (e) => {
    if (!down.current || Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 6) return;
    const hit = stageRef.current?.pick(e.clientX, e.clientY, (o) => o.userData.info);
    if (hit) setPick({ ...hit.object.userData.info, x: e.clientX, y: e.clientY }); else setPick(null);
  };

  const openStudio = () => { handoff.template = slug; go('studio'); };
  const pm = pick && materialByKey[pick.key];

  return (
    <div className="pv">
      <div className="pv-canvas" onPointerDown={onDown} onPointerUp={onUp}><canvas ref={cv} aria-label={`Інтерактивна 3D-модель: ${p.title}. Тягніть, щоб обертати; коліщатко або щипок — масштаб.`} /></div>
      {!ready && <div className="pv-loading tech mute">Будуємо сцену</div>}
      <AnimatePresence>{hint && ready && <motion.div className="pv-hint tech panel" style={{ padding: '10px 14px', borderRadius: 999 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{isTouch() ? 'Тягніть, щоб обертати · щипок — масштаб' : 'Тягніть, щоб обертати · коліщатко — масштаб · права кнопка — зсув'}</motion.div>}</AnimatePresence>

      <div className="pv-top">
        <div className="left">
          <a href="#labs" className="pv-back tech" data-cursor="НАЗАД">← Проєкти</a>
          <span className="tech mute">Лабораторія {p.no} / 08</span>
        </div>
        <div className="right">
          <button className="pill" onClick={() => setInfo(v => !v)} aria-expanded={info}>{info ? 'Закрити' : 'Інфо'}</button>
          <button className="pill solid" onClick={openStudio} data-cursor="ВІДКРИТИ">Редагувати в студії ↗</button>
        </div>
      </div>

      <motion.div className="pv-title" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}>
        <span className="tech">{p.sector} · {p.year}</span>
        <h1 style={{ '--fitvw': `${(86 / (Math.max(...p.lines.map(l => l.length)) * 0.6)).toFixed(2)}vw` }}>{p.lines[0]}<br />{p.lines[1]}</h1>
      </motion.div>

      <div className="pv-specs">
        {[['Типологія', p.typology], ['Площа', p.area], ['Рівні', p.levels], ['Матеріал', p.material], ['Статус', 'Концепт']].map(([k, v]) => <div key={k}><span>{k}</span><span>{v}</span></div>)}
      </div>

      <span className="pv-progress tech mute" ref={prog}>Наживо</span>

      <div className="dock">
        <div className="seg panel" role="group" aria-label="Камера">
          {def.cams.map((c, i) => <button key={c.name} className={cam === i ? 'on' : ''} onClick={() => toCam(i)} aria-pressed={cam === i}>{c.name}</button>)}
        </div>
        <div className="seg panel" role="group" aria-label="Режим відображення">
          {MODES.map(([k, l]) => <button key={k} className={mode === k ? 'on' : ''} onClick={() => setMode(k)} aria-pressed={mode === k}>{l}</button>)}
        </div>
        <div className="slider panel">
          <label className="tech" htmlFor="pv-sun">Сонце</label>
          <input id="pv-sun" type="range" min="6" max="20" step="0.05" value={hour} onChange={e => setHour(+e.target.value)} />
          <output className="tech" htmlFor="pv-sun">{fmtHour(hour)}</output>
        </div>
        <div className="slider panel">
          <label className="tech" htmlFor="pv-cut">Розріз</label>
          <input id="pv-cut" type="range" min="0" max="100" step="1" value={cut} onChange={e => setCut(+e.target.value)} />
          <output className="tech" htmlFor="pv-cut">{cut >= 100 ? 'Вимк.' : `${(0.2 + (cut / 100) * maxY.current).toFixed(1).replace('.', ',')} м`}</output>
        </div>
        <div className="seg panel"><button className={spin ? 'on' : ''} onClick={() => setSpin(v => !v)} aria-pressed={spin}>Обертання</button></div>
        <div className="spacer" />
        <div className="pv-arrows">
          <a className="round panel" href={`#project-${prev.slug}`} aria-label={`Попередній: ${prev.title}`}>←</a>
          <a className="round panel" href={`#project-${next.slug}`} aria-label={`Наступний: ${next.title}`}>→</a>
        </div>
      </div>

      {pick && (
        <div className="pv-pick panel" style={{ left: Math.min(pick.x + 16, innerWidth - 280), top: Math.min(pick.y + 16, innerHeight - 200) }}>
          <span className="tech mute">Зразок</span>
          <h4>{pm?.name || pick.name}</h4>
          {pm && <dl><dt>Обробка</dt><dd>{pm.finish}</dd><dt>Щільність</dt><dd>{pm.density} кг/м³</dd><dt>λ</dt><dd>{pm.lambda} Вт/(м·К)</dd></dl>}
        </div>
      )}

      <AnimatePresence>
        {info && (
          <motion.aside className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }} aria-label="Інформація про проєкт">
            <span className="tech mute">L—{p.no} · {p.sector}</span>
            <h2>{p.title}</h2>
            <p>{p.text}</p>
            <div className="pv-specs" style={{ position: 'static', width: 'auto', display: 'grid' }}>
              {[['Типологія', p.typology], ['Площа', p.area], ['Рівні', p.levels], ['Матеріал', p.material], ['Рік', p.year], ['Статус', 'Концепт']].map(([k, v]) => <div key={k}><span>{k}</span><span>{v}</span></div>)}
            </div>
            <h3 className="tech">План</h3>
            <div className="plan" dangerouslySetInnerHTML={{ __html: plan }} />
            <div style={{ marginTop: 12 }}><button className="pill" onClick={openStudio}>Відкрити цей план у студії ↗</button></div>
            <h3 className="tech">Палітра</h3>
            <div className="swatches">{p.palette.map(k => <span className="sw" key={k}><i style={{ background: MATERIALS[k]?.swatch }} />{MATERIALS[k]?.name}</span>)}</div>
            <h3 className="tech">Зображення</h3>
            <div className="gallery"><img src={p.wide} alt={`${p.title}, загальний вигляд`} loading="lazy" /><img src={p.detail} alt={`${p.title}, деталь`} loading="lazy" /></div>
            <a className="next" href={`#project-${next.slug}`} data-cursor="ДАЛІ"><span className="tech mute">Наступний проєкт · {next.no}</span><b>{next.title}</b><img src={next.cover} alt="" loading="lazy" /></a>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
