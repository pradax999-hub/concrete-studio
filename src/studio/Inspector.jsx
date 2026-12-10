import { useEffect, useRef, useState } from 'react';
import { get, set, useStudio, commit, removeSel, findSel, loadPlan, toast, plural } from './store.js';

const dc = (v, n) => (n == null ? String(v) : v.toFixed(n)).replace('.', ',');
const CAM_LABELS = { Iso: 'Ізо', Top: 'Згори', Front: 'Фронт', Eye: 'Очима' };
import { len, polyArea, polyPerimeter, planStats, uid, fromSpec, TEMPLATE_SPECS, generatePlan, emptyPlan, DEFAULTS } from './plan.js';
import { itemSymbol } from './planSvg.js';
import { CATALOG, CATS, SETS } from './catalog.js';
import { ROOM_DESIGNS, ROOM_TYPES } from './rooms.js';
import { MATERIALS, WALL_MATS, FLOOR_MATS, ITEM_MATS } from '../three/materials.js';
import { PROJECTS } from '../data/content.js';
import { CAMS } from './View3D.jsx';
import Icon from './icons.jsx';

const TABS = [['inspect', 'Параметри'], ['library', 'Бібліотека'], ['scene', 'Сцена'], ['file', 'Файл']];

function Num({ id, label, value, onCommit, step = 0.05, min = 0, max = 999, unit = 'м', digits = 2 }) {
  const [v, setV] = useState(value.toFixed(digits));
  useEffect(() => { setV(value.toFixed(digits)); }, [value]);
  const done = () => { const n = parseFloat(v); if (!isNaN(n)) onCommit(Math.max(min, Math.min(max, n))); else setV(value.toFixed(digits)); };
  return (
    <label className="fld" htmlFor={id}>
      <span>{label}</span>
      <span className="fld-in"><input id={id} type="number" inputMode="decimal" step={step} value={v} onChange={e => setV(e.target.value)} onBlur={done} onKeyDown={e => { if (e.key === 'Enter') { done(); e.currentTarget.blur(); } }} /><em>{unit}</em></span>
    </label>
  );
}

function Swatches({ keys, value, onPick, label }) {
  return (
    <div className="fld-col">
      <span className="lbl">{label} · <b>{MATERIALS[value]?.name || value}</b></span>
      <div className="mats-pick" role="radiogroup" aria-label={label}>
        {keys.map(k => <button key={k} role="radio" aria-checked={value === k} title={MATERIALS[k].name} className={value === k ? 'on' : ''} style={{ background: MATERIALS[k].swatch }} onClick={() => onPick(k)}><span className="sr">{MATERIALS[k].name}</span></button>)}
      </div>
    </div>
  );
}

const upd = (kind, id, fn) => commit(p => { const list = { wall: p.walls, opening: p.openings, item: p.items, room: p.rooms }[kind]; const e = list.find(x => x.id === id); if (e) fn(e, p); });

function Inspect() {
  const plan = useStudio(s => s.plan);
  const sel = useStudio(s => s.sel);
  const wallT = useStudio(s => s.wallT);
  const wallMat = useStudio(s => s.wallMat);
  const e = findSel(plan, sel);
  if (!e) {
    const st = planStats(plan);
    return (
      <div className="ins">
        <label className="fld-col" htmlFor="pname"><span className="lbl">Назва проєкту</span><input id="pname" className="txt" value={plan.name} onChange={ev => { const v = ev.target.value; set(s => ({ plan: { ...s.plan, name: v } })); }} onBlur={() => commit(() => {})} /></label>
        <div className="stats">
          {[['Стіни', st.walls], ['Довжина стін', `${dc(st.wallLen, 1)} м`], ['Кімнати', st.rooms], ['Площа підлоги', `${dc(st.area, 1)} м²`], ['Прорізи', st.openings], ['Об’єкти', st.items]].map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}
        </div>
        <h4 className="lbl">Нові стіни</h4>
        <Num id="nw-t" label="Товщина" value={wallT} step={0.05} min={0.05} max={1} onCommit={v => set({ wallT: v })} />
        <Num id="nw-h" label="Висота (усі стіни)" value={plan.wallH} step={0.1} min={2} max={12} onCommit={v => commit(p => { p.wallH = v; for (const w of p.walls) w.h = v; })} />
        <Swatches label="Матеріал" keys={WALL_MATS} value={wallMat} onPick={k => set({ wallMat: k })} />
        <p className="note">Виберіть стіну, кімнату, проріз або об’єкт, щоб редагувати. Клавіші: V вибір · W стіна · R кімната · D двері · N вікно · F об’єкт · M рулетка · H рух.</p>
      </div>
    );
  }
  const head = (t, sub) => <div className="ins-head"><span className="lbl">{sub}</span><h3>{t}</h3></div>;
  const actions = (extra) => <div className="ins-act">{extra}<button className="btn ghost" onClick={removeSel}><Icon n="trash" s={16} />Видалити</button></div>;

  if (sel.kind === 'wall') {
    const L = len(e);
    const setLen = (nl) => commit(p => {
      const w = p.walls.find(x => x.id === e.id); const dx = (w.x2 - w.x1) / L, dy = (w.y2 - w.y1) / L;
      const ox = w.x2, oy = w.y2, nx = w.x1 + dx * nl, ny = w.y1 + dy * nl;
      for (const o of p.walls) { if (Math.hypot(o.x1 - ox, o.y1 - oy) < 0.01) { o.x1 = nx; o.y1 = ny; } if (Math.hypot(o.x2 - ox, o.y2 - oy) < 0.01) { o.x2 = nx; o.y2 = ny; } }
    });
    const addOp = (kind) => { const id = uid('o'); const D = DEFAULTS[kind]; commit(p => p.openings.push({ id, wall: e.id, kind, pos: L / 2, w: Math.min(D.w, L - 0.2), h: D.h, sill: D.sill })); set({ sel: { kind: 'opening', id } }); };
    return (
      <div className="ins">
        {head('Стіна', `${Math.round(Math.atan2(-(e.y2 - e.y1), e.x2 - e.x1) * 180 / Math.PI)}° · ${plural(plan.openings.filter(o => o.wall === e.id).length, ['проріз', 'прорізи', 'прорізів'])}`)}
        <Num id="w-len" label="Довжина" value={L} min={0.1} max={200} onCommit={setLen} />
        <Num id="w-t" label="Товщина" value={e.t} min={0.05} max={1.5} onCommit={v => upd('wall', e.id, w => { w.t = v; })} />
        <Num id="w-h" label="Висота" value={e.h ?? plan.wallH} step={0.1} min={0.3} max={15} onCommit={v => upd('wall', e.id, w => { w.h = v; })} />
        <Swatches label="Матеріал" keys={WALL_MATS} value={e.mat} onPick={k => upd('wall', e.id, w => { w.mat = k; })} />
        {actions(<><button className="btn" onClick={() => addOp('door')}><Icon n="door" s={16} />Додати двері</button><button className="btn" onClick={() => addOp('window')}><Icon n="window" s={16} />Додати вікно</button></>)}
      </div>
    );
  }
  if (sel.kind === 'opening') {
    const w = plan.walls.find(x => x.id === e.wall);
    const L = w ? len(w) : 1;
    return (
      <div className="ins">
        {head(e.kind === 'door' ? 'Двері' : 'Вікно', `На стіні ${dc(L, 2)} м`)}
        <div className="seg2">{['door', 'window'].map(k => <button key={k} className={e.kind === k ? 'on' : ''} onClick={() => upd('opening', e.id, o => { o.kind = k; const D = DEFAULTS[k]; o.h = D.h; o.sill = D.sill; })}>{k === 'door' ? 'двері' : 'вікно'}</button>)}</div>
        <Num id="o-w" label="Ширина" value={e.w} min={0.3} max={L - 0.1} onCommit={v => upd('opening', e.id, o => { o.w = v; })} />
        <Num id="o-h" label="Висота" value={e.h} min={0.2} max={12} onCommit={v => upd('opening', e.id, o => { o.h = v; })} />
        <Num id="o-s" label="Підвіконня" value={e.sill} min={0} max={10} onCommit={v => upd('opening', e.id, o => { o.sill = v; })} />
        <Num id="o-p" label="Від початку стіни" value={e.pos - e.w / 2} min={0} max={L} onCommit={v => upd('opening', e.id, o => { o.pos = v + o.w / 2; })} />
        {actions(e.kind === 'door' && <button className="btn" onClick={() => upd('opening', e.id, o => { o.flip = !o.flip; })}><Icon n="rotate" s={16} />Змінити відкривання</button>)}
      </div>
    );
  }
  if (sel.kind === 'room') {
    return (
      <div className="ins">
        {head(e.name, plural(e.pts.length, ['кут', 'кути', 'кутів']))}
        <label className="fld-col" htmlFor="r-name"><span className="lbl">Назва</span><input id="r-name" className="txt" defaultValue={e.name} key={e.id} onBlur={ev => upd('room', e.id, r => { r.name = ev.target.value || 'Кімната'; })} onKeyDown={ev => { if (ev.key === 'Enter') ev.currentTarget.blur(); }} /></label>
        <div className="stats"><div><span>Площа</span><b>{dc(polyArea(e.pts), 2)} м²</b></div><div><span>Периметр</span><b>{dc(polyPerimeter(e.pts), 2)} м</b></div></div>
        <Swatches label="Підлога" keys={FLOOR_MATS} value={e.floor} onPick={k => upd('room', e.id, r => { r.floor = k; })} />
        {actions()}
      </div>
    );
  }
  const def = CATALOG[e.type];
  const dup = () => { const id = uid('i'); commit(p => { const it = p.items.find(i => i.id === e.id); p.items.push({ ...it, id, x: it.x + 0.4, y: it.y + 0.4 }); }); set({ sel: { kind: 'item', id } }); };
  return (
    <div className="ins">
      {head(def?.name || e.type, def?.group)}
      <div className="grid2">
        <Num id="i-x" label="X" value={e.x} min={-999} onCommit={v => upd('item', e.id, i => { i.x = v; })} />
        <Num id="i-y" label="Y" value={e.y} min={-999} onCommit={v => upd('item', e.id, i => { i.y = v; })} />
        <Num id="i-w" label="Ширина" value={e.w ?? def.w} min={0.05} onCommit={v => upd('item', e.id, i => { i.w = v; })} />
        <Num id="i-d" label="Глибина" value={e.d ?? def.d} min={0.05} onCommit={v => upd('item', e.id, i => { i.d = v; })} />
        <Num id="i-h" label="Висота" value={e.h ?? def.h} min={0.01} onCommit={v => upd('item', e.id, i => { i.h = v; })} />
        <Num id="i-r" label="Поворот" value={e.rot || 0} step={15} min={-360} max={720} unit="°" digits={0} onCommit={v => upd('item', e.id, i => { i.rot = ((v % 360) + 360) % 360; })} />
      </div>
      <div className="seg2">{[-90, -15, 15, 90].map(d => <button key={d} onClick={() => upd('item', e.id, i => { i.rot = (((i.rot || 0) + d) % 360 + 360) % 360; })}>{d > 0 ? '+' : ''}{d}°</button>)}</div>
      {(def?.mats ?? ITEM_MATS).length > 0 && <Swatches label="Матеріал" keys={(def?.mats ?? ITEM_MATS).includes(e.mat ?? def.mat) ? (def?.mats ?? ITEM_MATS) : [e.mat ?? def.mat, ...(def?.mats ?? ITEM_MATS)]} value={e.mat ?? def.mat} onPick={k => upd('item', e.id, i => { i.mat = k; })} />}
      {actions(<button className="btn" onClick={dup}><Icon n="copy" s={16} />Дублювати</button>)}
    </div>
  );
}

function Thumb({ src, sym, size = 40 }) {
  const [bad, setBad] = useState(false);
  if (!bad) return <img src={src} alt="" loading="lazy" onError={() => setBad(true)} />;
  const sc = size / Math.max(sym.w, sym.d2);
  return <svg width="56" height="56" viewBox="-28 -28 56 56" aria-hidden="true"><g transform={`scale(${sc})`}><path d={sym.d} fill="none" stroke="currentColor" strokeWidth={1.1 / sc} /></g></svg>;
}

function Library() {
  const itemType = useStudio(s => s.itemType);
  const setKey = useStudio(s => s.setKey);
  const tool = useStudio(s => s.tool);
  const cat = useStudio(s => s.libCat);
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const match = (name, group = '') => !query || name.toLowerCase().includes(query) || group.toLowerCase().includes(query);
  const designKey = useStudio(s => s.designKey);
  let body;
  if (cat === 'rooms') {
    const list = ROOM_DESIGNS.filter(r => match(r.name, r.style));
    body = (
      <div className="sets">
        {ROOM_TYPES.filter(([t]) => t !== 'all').map(([t, tl]) => {
          const rows = list.filter(r => r.type === t);
          if (!rows.length) return null;
          return (
            <div key={t} style={{ display: 'grid', gap: 6 }}>
              <h4 className="lbl">{tl}</h4>
              {rows.map(r => (
                <button key={r.key} className={tool === 'design' && designKey === r.key ? 'on' : ''} onClick={() => set({ tool: 'design', designKey: r.key, picked: Date.now() })} aria-pressed={tool === 'design' && designKey === r.key}>
                  <Thumb src={`img/room/${r.key}-t.webp`} sym={{ d: '', w: 1, d2: 1 }} />
                  <span><b>{r.name}</b><em>{dc(r.w, 1)} × {dc(r.d, 1)} м · {dc(r.w * r.d, 1)} м²<br />{r.style}</em></span>
                </button>
              ))}
            </div>
          );
        })}
        {!list.length && <p className="note">Немає кімнат за запитом «{q}».</p>}
      </div>
    );
  } else if (cat === 'sets') {
    const list = Object.entries(SETS).filter(([, v]) => match(v.name, v.note));
    body = (
      <div className="sets">
        {list.map(([k, v]) => (
          <button key={k} className={tool === 'set' && setKey === k ? 'on' : ''} onClick={() => set({ tool: 'set', setKey: k, picked: Date.now() })} aria-pressed={tool === 'set' && setKey === k}>
            <Thumb src={`img/set/${k}.webp`} sym={{ d: '', w: 1, d2: 1 }} />
            <span><b>{v.name}</b><em>{v.note} · {v.items.length} objects</em></span>
          </button>
        ))}
        {!list.length && <p className="note">Немає наборів за запитом «{q}».</p>}
      </div>
    );
  } else {
    const groups = {};
    for (const [k, v] of Object.entries(CATALOG)) if ((query ? true : v.cat === cat) && match(v.name, v.group)) (groups[query ? v.cat + ' · ' + v.group : v.group] ||= []).push([k, v]);
    body = Object.keys(groups).length ? Object.entries(groups).map(([gname, list]) => (
      <div key={gname}>
        <h4 className="lbl">{gname}</h4>
        <div className="lib">
          {list.map(([k, v]) => (
            <button key={k} className={tool === 'item' && itemType === k ? 'on' : ''} onClick={() => set({ tool: 'item', itemType: k, picked: Date.now() })} aria-pressed={tool === 'item' && itemType === k} title={`${v.name} · ${dc(v.w)} × ${dc(v.d)} × ${dc(v.h)} м`}>
              <Thumb src={`img/obj/${k}.webp`} sym={itemSymbol({ type: k, ...v })} />
              <span>{v.name}</span><em>{dc(v.w)}×{dc(v.d)} м</em>
            </button>
          ))}
        </div>
      </div>
    )) : <p className="note">Нічого не знайдено за запитом «{q}».</p>;
  }
  return (
    <div className="ins">
      <div className="seg2 libcats" role="tablist" aria-label="Категорія бібліотеки">
        {CATS.map(([k, l]) => <button key={k} role="tab" aria-selected={cat === k} className={cat === k ? 'on' : ''} onClick={() => set({ libCat: k })}>{l}</button>)}
      </div>
      <input className="txt" type="search" placeholder="Пошук об’єктів, наборів і кімнат" aria-label="Пошук у бібліотеці" value={q} onChange={e => setQ(e.target.value)} />
      <p className="note">{cat === 'rooms' ? 'Виберіть дизайн кімнати й клікніть по плану або землі в 3D: з’являться стіни, підлога, двері, вікна й меблі. Потім усе можна змінити.' : cat === 'sets' ? 'Виберіть набір і клікніть по плану або землі в 3D: усі предмети з’являться одразу, їх можна рухати окремо.' : 'Виберіть об’єкт і клікніть по плану або землі в 3D. Вибраний об’єкт можна перетягувати.'}</p>
      {body}
    </div>
  );
}

const fmtH = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;

function Scene() {
  const S = useStudio(s => s);
  return (
    <div className="ins">
      <h4 className="lbl">Світло 3D</h4>
      <div className="slider2"><label htmlFor="sc-sun">Сонце</label><input id="sc-sun" type="range" min="6" max="20" step="0.05" value={S.hour} onChange={e => set({ hour: +e.target.value })} /><output htmlFor="sc-sun">{fmtH(S.hour)}</output></div>
      <h4 className="lbl">Покриття ділянки</h4>
      <div className="seg2">{[['grass', 'Газон'], ['gravel', 'Гравій'], ['pavers', 'Плитка'], ['earth', 'Луг'], ['concreteDark', 'Темне']].map(([k, l]) => <button key={k} className={(S.plan.site || 'grass') === k ? 'on' : ''} onClick={() => commit(p => { p.site = k; })}>{l}</button>)}</div>
      <h4 className="lbl">Відображення</h4>
      <div className="seg2">{[['render', 'Рендер'], ['clay', 'Глина'], ['line', 'Лінії'], ['xray', 'Рентген']].map(([k, l]) => <button key={k} className={S.mode === k ? 'on' : ''} onClick={() => set({ mode: k })}>{l}</button>)}</div>
      <label className="tog"><input type="checkbox" checked={S.cut} onChange={e => set({ cut: e.target.checked })} /><span>Розріз стін на 1,2 м</span></label>
      <h4 className="lbl">Камера</h4>
      <div className="seg2">{CAMS.map(c => <button key={c} onClick={() => window.dispatchEvent(new CustomEvent('studio:cam', { detail: c }))}>{CAM_LABELS[c] || c}</button>)}</div>
      <h4 className="lbl">Креслення</h4>
      <label className="fld" htmlFor="sc-grid"><span>Сітка</span><select id="sc-grid" value={S.grid} onChange={e => set({ grid: +e.target.value })}>{[0.05, 0.1, 0.25, 0.5, 1].map(g => <option key={g} value={g}>{g < 1 ? `${g * 100} см` : '1 м'}</option>)}</select></label>
      <label className="tog"><input type="checkbox" checked={S.snap} onChange={e => set({ snap: e.target.checked })} /><span>Прив’язка до сітки</span></label>
      <label className="tog"><input type="checkbox" checked={S.ortho} onChange={e => set({ ortho: e.target.checked })} /><span>Прив’язка кутів до 45°</span></label>
      <label className="tog"><input type="checkbox" checked={S.dims} onChange={e => set({ dims: e.target.checked })} /><span>Показувати розміри</span></label>
      <button className="btn" onClick={() => window.dispatchEvent(new Event('studio:fit'))}><Icon n="fit" s={16} />Вмістити план</button>
    </div>
  );
}

function File({ onExport }) {
  const [gen, setGen] = useState({ w: 14, d: 10, rooms: 5, seed: 7 });
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef(null);
  const run = (g) => { setGen(g); loadPlan(generatePlan(g, CATALOG), `Згенеровано план · зерно ${g.seed}`); };
  const imp = async (ev) => {
    const f = ev.target.files?.[0];
    if (!f) return;
    try {
      const p = JSON.parse(await f.text());
      if (!Array.isArray(p.walls) || !Array.isArray(p.rooms)) throw new Error('shape');
      p.openings ||= []; p.items ||= []; p.wallH ||= 3; p.name ||= f.name.replace(/\.json$/, '');
      loadPlan(p, `Імпортовано: ${p.name}`);
    } catch { toast('Цей файл не є планом Concrete Studio'); }
    ev.target.value = '';
  };
  return (
    <div className="ins">
      <h4 className="lbl">Плани лабораторії</h4>
      <div className="tpl">
        {PROJECTS.map(p => <button key={p.slug} onClick={() => loadPlan(fromSpec(TEMPLATE_SPECS[p.slug]), `Відкрито: ${p.title}`)}><img src={p.cover} alt="" loading="lazy" /><span>{p.title}</span></button>)}
      </div>
      <h4 className="lbl">Генератор</h4>
      <p className="note">За правилами: ділить контур на кімнати, потім розставляє двері, вікна та меблі відповідно до типу кімнати.</p>
      <div className="grid2">
        <Num id="g-w" label="Ширина" value={gen.w} step={0.5} min={6} max={40} digits={1} onCommit={v => setGen({ ...gen, w: v })} />
        <Num id="g-d" label="Глибина" value={gen.d} step={0.5} min={6} max={30} digits={1} onCommit={v => setGen({ ...gen, d: v })} />
        <Num id="g-r" label="Кімнати" value={gen.rooms} step={1} min={2} max={9} unit="" digits={0} onCommit={v => setGen({ ...gen, rooms: Math.round(v) })} />
        <Num id="g-s" label="Зерно" value={gen.seed} step={1} min={1} max={9999} unit="" digits={0} onCommit={v => setGen({ ...gen, seed: Math.round(v) })} />
      </div>
      <div className="ins-act"><button className="btn solid" onClick={() => run(gen)}><Icon n="spark" s={16} />Згенерувати</button><button className="btn" onClick={() => run({ ...gen, seed: 1 + Math.floor(Math.random() * 9999) })}>Випадково</button></div>
      <h4 className="lbl">Експорт</h4>
      <div className="ins-act wrap">
        <button className="btn" onClick={() => onExport('json')}><Icon n="download" s={16} />Дані плану</button>
        <button className="btn" onClick={() => onExport('plan')}><Icon n="plan2d" s={16} />Зображення плану</button>
        <button className="btn" onClick={() => onExport('render')}><Icon n="cube" s={16} />3D-рендер</button>
        <button className="btn" onClick={() => fileRef.current.click()}><Icon n="upload" s={16} />Імпорт даних</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={imp} />
      </div>
      <h4 className="lbl">Новий</h4>
      {!confirm ? <button className="btn" onClick={() => setConfirm(true)}><Icon n="plus" s={16} />Порожній план</button> : (
        <div className="ins-act"><span className="note" style={{ margin: 0 }}>Очистити план? Скасування поверне його.</span><button className="btn solid" onClick={() => { loadPlan(emptyPlan(), 'Порожній план'); setConfirm(false); set({ tool: 'wall' }); }}>Очистити</button><button className="btn" onClick={() => setConfirm(false)}>Залишити</button></div>
      )}
    </div>
  );
}

export default function Inspector({ onExport }) {
  const tab = useStudio(s => s.tab);
  return (
    <div className="insp">
      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => set({ tab: k })}>{l}</button>)}</div>
      <div className="insp-body">
        {tab === 'inspect' && <Inspect />}
        {tab === 'library' && <Library />}
        {tab === 'scene' && <Scene />}
        {tab === 'file' && <File onExport={onExport} />}
      </div>
    </div>
  );
}

export { get };
