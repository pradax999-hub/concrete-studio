import { useEffect, useLayoutEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { get, set, useStudio, undo, redo, removeSel, commit, loadPlan, toast, plural } from './store.js';
import { fromSpec, TEMPLATE_SPECS, uid, planStats } from './plan.js';
import { planSVG } from './planSvg.js';
import { handoff, useMedia } from '../lib/hooks.js';
import { projectBySlug } from '../data/content.js';
import Plan2D, { HINTS } from './Plan2D.jsx';
import View3D from './View3D.jsx';
import Inspector from './Inspector.jsx';
import Icon from './icons.jsx';
import { designPlan, designByKey } from './rooms.js';
import './studio.css';

const TOOLS = [['select', 'Вибір', 'V'], ['pan', 'Рух', 'H'], ['wall', 'Стіна', 'W'], ['room', 'Кімната', 'R'], ['door', 'Двері', 'D'], ['window', 'Вікно', 'N'], ['item', 'Об’єкт', 'F'], ['measure', 'Рулетка', 'M']];
const KEYS = { v: 'select', h: 'pan', w: 'wall', r: 'room', d: 'door', n: 'window', f: 'item', m: 'measure' };
const slugify = (s) => (s || 'plan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';

export default function Studio() {
  const tool = useStudio(s => s.tool);
  const view = useStudio(s => s.view);
  const plan = useStudio(s => s.plan);
  const sel = useStudio(s => s.sel);
  const past = useStudio(s => s.past.length);
  const future = useStudio(s => s.future.length);
  const savedAt = useStudio(s => s.savedAt);
  const cursor = useStudio(s => s.cursor);
  const zoom = useStudio(s => s.zoom);
  const toastMsg = useStudio(s => s.toast);
  const narrow = useMedia('(max-width: 860px)');
  const [sheet, setSheet] = useState(false);
  const [exp, setExp] = useState(null);
  const v = narrow && view === 'split' ? '2d' : view;

  useEffect(() => {
    if (handoff.design && designByKey[handoff.design]) {
      loadPlan(designPlan(handoff.design), `Відкрито в студії: ${designByKey[handoff.design].name}`);
      handoff.design = null;
    }
    if (handoff.template && TEMPLATE_SPECS[handoff.template]) {
      loadPlan(fromSpec(TEMPLATE_SPECS[handoff.template]), `Відкрито в студії: ${projectBySlug[handoff.template]?.title}`);
      handoff.template = null;
    }
  }, []);
  useLayoutEffect(() => {
    document.documentElement.classList.add('studio-mode');
    return () => document.documentElement.classList.remove('studio-mode');
  }, []);

  useEffect(() => { if (narrow && sel) setSheet(true); }, [sel?.id]);
  const picked = useStudio(s => s.picked);
  useEffect(() => { if (narrow && picked) { setSheet(false); toast('Торкніться плану або землі в 3D, щоб поставити'); } }, [picked]);

  useEffect(() => {
    const key = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (mod && k === 'y') { e.preventDefault(); redo(); return; }
      if (mod && k === 'd') {
        e.preventDefault();
        const S = get();
        if (S.sel?.kind === 'item') { const id = uid('i'); commit(p => { const it = p.items.find(i => i.id === S.sel.id); if (it) p.items.push({ ...it, id, x: it.x + 0.4, y: it.y + 0.4 }); }); set({ sel: { kind: 'item', id } }); }
        return;
      }
      if (mod) return;
      if (k === 'delete' || k === 'backspace') { e.preventDefault(); removeSel(); return; }
      if (k === 'escape') { set({ sel: null, tool: 'select' }); return; }
      if (KEYS[k]) { set({ tool: KEYS[k], ...(KEYS[k] === 'item' ? { tab: 'library' } : {}) }); return; }
      if (k === '1') set({ view: '2d' }); if (k === '2') set({ view: 'split' }); if (k === '3') set({ view: '3d' });
      if (k === '0') window.dispatchEvent(new Event('studio:fit'));
      const S = get();
      if (S.sel?.kind === 'item' && (k === 'q' || k === 'e')) {
        const d = (k === 'q' ? -1 : 1) * (e.shiftKey ? 90 : 15);
        commit(p => { const it = p.items.find(i => i.id === S.sel.id); if (it) it.rot = (((it.rot || 0) + d) % 360 + 360) % 360; });
      }
      if (S.sel && ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k) && (S.sel.kind === 'item' || S.sel.kind === 'room')) {
        e.preventDefault();
        const st = e.shiftKey ? 0.5 : 0.05;
        const dx = k === 'arrowleft' ? -st : k === 'arrowright' ? st : 0, dy = k === 'arrowup' ? -st : k === 'arrowdown' ? st : 0;
        commit(p => {
          if (S.sel.kind === 'item') { const it = p.items.find(i => i.id === S.sel.id); if (it) { it.x += dx; it.y += dy; } }
          else { const r = p.rooms.find(i => i.id === S.sel.id); if (r) r.pts = r.pts.map(([x, y]) => [x + dx, y + dy]); }
        });
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  const doExport = (kind) => {
    const p = get().plan;
    const name = slugify(p.name);
    if (kind === 'json') { setExp({ kind, text: JSON.stringify(p, null, 2), file: `${name}.json` }); return; }
    if (kind === 'plan') {
      const svg = planSVG(p, { W: 1600, H: 1200, pad: 80, bg: '#0b0b0b' });
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; c.getContext('2d').drawImage(img, 0, 0); setExp({ kind, img: c.toDataURL('image/png'), file: `${name}-plan.png` }); };
      img.onerror = () => setExp({ kind, img: url, file: `${name}-plan.svg` });
      img.src = url;
      return;
    }
    const st = window.__studioStage;
    if (!st) { toast('Спершу відкрийте 3D-вигляд'); set({ view: 'split' }); return; }
    setExp({ kind, img: st.snapshot('image/png'), file: `${name}-render.png` });
  };

  const copy = async (text) => { try { await navigator.clipboard.writeText(text); toast('Скопійовано в буфер обміну'); } catch { toast('Копіювання заблоковано: виділіть текст і скопіюйте вручну'); } };
  const stats = planStats(plan);

  return (
    <div className={`st view-${v}`}>
      <header className="st-top">
        <a href="#core" className="st-back" aria-label="Назад на сайт"><Icon n="back" /></a>
        <a href="#" className="st-logo">Concrete <small>Studio</small></a>
        <input className="st-name" aria-label="Назва проєкту" value={plan.name} onChange={e => { const val = e.target.value; set(s => ({ plan: { ...s.plan, name: val } })); }} />
        <div className="st-views seg" role="group" aria-label="Вигляд">
          {[['2d', '2D', 'plan2d'], ...(narrow ? [] : [['split', 'Разом', 'split']]), ['3d', '3D', 'cube']].map(([k, l, ic]) => <button key={k} className={v === k ? 'on' : ''} onClick={() => set({ view: k })} aria-pressed={v === k}><Icon n={ic} s={16} /><span>{l}</span></button>)}
        </div>
        <div className="st-right">
          <button className="ib" onClick={undo} disabled={!past} aria-label="Скасувати" title="Скасувати (Ctrl+Z)"><Icon n="undo" /></button>
          <button className="ib" onClick={redo} disabled={!future} aria-label="Повторити" title="Повторити (Ctrl+Shift+Z)"><Icon n="redo" /></button>
          <span className="st-saved">{savedAt ? (savedAt === 'restored' ? 'Відновлено' : `Збережено ${savedAt}`) : 'Приклад плану'}</span>
          <button className="btn solid st-exp" onClick={() => set({ tab: 'file' }) || (narrow && setSheet(true))}><Icon n="download" s={16} /><span>Експорт</span></button>
        </div>
      </header>

      <nav className="st-tools" aria-label="Інструменти">
        {TOOLS.map(([k, l, key]) => <button key={k} className={tool === k || (k === 'item' && (tool === 'set' || tool === 'design')) ? 'on' : ''} onClick={() => set({ tool: k, ...(k === 'item' ? { tab: 'library' } : {}) })} aria-pressed={tool === k} title={`${l} (${key})`}><Icon n={k} /><span>{l}</span></button>)}
        <i className="st-sep" />
        <button onClick={removeSel} disabled={!sel} title="Видалити (Del)"><Icon n="trash" /><span>Видалити</span></button>
        <button onClick={() => window.dispatchEvent(new Event('studio:fit'))} title="Вмістити (0)"><Icon n="fit" /><span>Вмістити</span></button>
        {narrow && <button className={sheet ? 'on' : ''} onClick={() => setSheet(s => !s)} aria-expanded={sheet}><Icon n="panel" /><span>Панель</span></button>}
      </nav>

      <main className="st-main">
        {v !== '3d' && <section className="st-pane p2" aria-label="2D-план"><span className="pane-tag tech">План · 2D</span><Plan2D /></section>}
        {v !== '2d' && <section className="st-pane p3" aria-label="3D-модель"><span className="pane-tag tech">Модель · 3D</span><View3D /></section>}
        <AnimatePresence>{toastMsg && <motion.div className="st-toast" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{toastMsg}</motion.div>}</AnimatePresence>
      </main>

      <aside className={`st-panel ${sheet ? 'open' : ''}`} aria-label="Властивості">
        {narrow && <button className="sheet-grip" onClick={() => setSheet(false)} aria-label="Закрити панель"><i /></button>}
        <Inspector onExport={doExport} />
      </aside>

      <footer className="st-status tech">
        <span className="st-hint">{HINTS[tool]}</span>
        <span>{cursor ? `X ${cursor.x.toFixed(2).replace('.', ',')}  Y ${cursor.y.toFixed(2).replace('.', ',')}` : 'X —  Y —'}</span>
        <span>{Math.round(zoom)} пкс/м</span>
        <span>{plural(stats.walls, ['стіна', 'стіни', 'стін'])} · {stats.area.toFixed(1).replace('.', ',')} м²</span>
      </footer>

      <AnimatePresence>
        {exp && (
          <motion.div className="modal-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setExp(null)}>
            <motion.div className="modal" role="dialog" aria-modal="true" aria-label="Експорт" initial={{ y: 30 }} animate={{ y: 0 }} exit={{ y: 30 }} onClick={e => e.stopPropagation()}>
              <div className="modal-head"><h3>{exp.kind === 'json' ? 'Дані плану' : exp.kind === 'plan' ? 'Зображення плану' : '3D-рендер'}</h3><button className="ib" onClick={() => setExp(null)} aria-label="Закрити"><Icon n="close" /></button></div>
              {exp.text ? <textarea readOnly value={exp.text} aria-label="JSON плану" /> : <img src={exp.img} alt="Попередній перегляд експорту" />}
              <div className="ins-act wrap">
                {exp.text && <button className="btn solid" onClick={() => copy(exp.text)}><Icon n="copy" s={16} />Копіювати JSON</button>}
                <a className="btn" href={exp.text ? 'data:application/json;charset=utf-8,' + encodeURIComponent(exp.text) : exp.img} download={exp.file}><Icon n="download" s={16} />Завантажити {exp.file}</a>
              </div>
              <p className="note">{exp.text ? 'Пізніше цей файл можна імпортувати: Файл · Імпорт даних.' : 'Якщо завантаження тут заблоковане, збережіть зображення правою кнопкою миші або довгим натисканням.'}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
