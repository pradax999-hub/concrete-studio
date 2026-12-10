import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS, SECTORS, MATERIAL_CARDS } from '../data/content.js';
import { useFit, isTouch, reduced, go, handoff } from '../lib/hooks.js';
import { ROOM_DESIGNS, ROOM_TYPES } from '../studio/rooms.js';
import { MATERIALS } from '../three/materials.js';
import { CATALOG } from '../studio/catalog.js';
import HeroObject from '../components/HeroObject.jsx';
import { planSVG } from '../studio/planSvg.js';
import { fromSpec, TEMPLATE_SPECS } from '../studio/plan.js';

gsap.registerPlugin(ScrollTrigger);

const Chars = ({ text }) => <>{[...text].map((c, i) => <span className="ch" key={i}>{c === ' ' ? ' ' : c}</span>)}</>;

function Fit({ text, className = '', tag: T = 'span', ...rest }) {
  const ref = useRef(null);
  useFit(ref, [text]);
  return <div style={{ width: '100%' }}><T ref={ref} className={`fit ${className}`} {...rest}><span className="mask"><Chars text={text} /></span></T></div>;
}

function Hero() {
  return (
    <section className="hero" id="top">
      <div className="hero-meta tech" data-line>
        <span>Головна · 2026</span>
        <span className="mute">Цифрова архітектурна студія</span>
        <span className="mute">Концепти, зібрані наживо</span>
        <span>Проєкти 08 · Сектори 07</span>
      </div>
      <h1 className="sr">Concrete Studio — студія архітектури</h1>
      <Fit text="Студія" className="hero-word1" aria-hidden="true" />
      <div className="hero-mid">
        <figure className="hero-plate plate-a" data-speed="0.6">
          <img src="img/brutalist-villa-detail.webp" alt="Бруталістська вілла, басейн під консоллю" />
          <figcaption className="tech">П—01 Вілла</figcaption>
        </figure>
        <div className="hero-obj">
          <HeroObject />
          <span className="tech mute" style={{ left: 0, top: '22%' }}>Рис. 0 — Композиція наживо</span>
          <span className="tech mute" style={{ right: 0, bottom: '30%' }}>WebGL наживо · повертається за курсором</span>
        </div>
        <figure className="hero-plate plate-b float" data-speed="-0.8">
          <img src="img/concrete-residence-cover.webp" alt="Бетонна резиденція, ребра в ранковому світлі" />
          <figcaption className="tech">П—02 Резиденція</figcaption>
        </figure>
      </div>
      <Fit text="Архітектури" className="hero-word2" aria-hidden="true" />
      <div className="hero-foot">
        <p data-fade>Concrete Studio — цифрова майстерня архітектури, інтер’єрів і ландшафтів. Накресліть план, підніміть його в 3D і вивчіть у скісному світлі.</p>
        <div className="hero-scroll tech mute" data-fade><i />Гортайте</div>
        <div className="cta" data-fade>
          <a className="pill" href="#labs" data-cursor="ПРОЄКТИ">Дивитися проєкти ↓</a>
          <a className="pill solid" href="#studio" data-cursor="ВІДКРИТИ">Відкрити студію ↗</a>
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const words = ['Архітектура', 'Інтер’єри', 'Ландшафти', 'Матеріали', 'Лабораторія', 'Ядро'];
  const row = words.map((w, i) => <span key={i}>{i % 2 ? <i>{w}</i> : w} —</span>);
  return <div className="marquee" aria-hidden="true"><div className="marquee-track">{row}{row}</div></div>;
}

function About() {
  const text = 'Ми креслимо сирим матеріалом і точним світлом. Кожен проєкт тут — робоча модель: відкрийте її, поверніть сонце, зробіть розріз, а потім перенесіть план у студію й зробіть його своїм.';
  return (
    <section className="band" id="about">
      <div className="about">
        <div className="about-k tech mute">(Про нас) <br />Практика студії</div>
        <p className="about-statement" data-words>{text.split(' ').map((w, i) => <span className="w" key={i}>{w} </span>)}</p>
        <div className="about-list">
          {[['План', 'Стіни, кімнати, двері та вікна з прив’язкою і розмірами.'], ['Об’єм', 'План перетворюється на освітлену 3D-модель просто під час креслення.'], ['Аналіз', 'Сонце з 6:00 до 20:00, розрізи, режими «глина» та «лінії».'], ['Обмін', 'Експорт плану, рендеру та даних моделі.']].map(([b, p], i) => (
            <div key={b} data-fade><span className="tech mute">({String(i + 1).padStart(2, '0')})</span><b>{b}</b><p>{p}</p></div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FILTERS = [
  ['Усі', () => true],
  ['Архітектура', p => ['Архітектура', 'Дизайн екстер’єру', '3D-візуалізація'].includes(p.sector)],
  ['Інтер’єри', p => p.sector === 'Дизайн інтер’єру'],
  ['Ландшафт', p => p.sector === 'Ландшафтна архітектура'],
  ['Дослідження', p => p.sector === 'Дослідження матеріалів'],
];

function Labs() {
  const [f, setF] = useState(0);
  return (
    <section className="band" id="labs">
      <div className="sec-head">
        <div className="sec-fit"><Fit text="Лабораторія" tag="h2" data-title /></div>
        <div className="sec-sub">
          <h3>/ Архітектурні експерименти <span className="mute">(08)</span></h3>
          <p>Вісім концептуальних досліджень — кожне є живою моделлю, яку можна обертати, освітлювати й розрізати. Оберіть, щоб відкрити.</p>
          <div className="filters" role="group" aria-label="Фільтр проєктів">
            {FILTERS.map(([n], i) => <button key={n} className={`chip ${f === i ? 'on' : ''}`} aria-pressed={f === i} onClick={() => setF(i)}>{n}</button>)}
          </div>
        </div>
      </div>
      <div className="labs">
        {PROJECTS.map(p => {
          const on = FILTERS[f][1](p);
          return (
            <a key={p.slug} href={`#project-${p.slug}`} className={`card L-${p.layout} ${on ? '' : 'dim'}`} data-cursor="ВІДКРИТИ" tabIndex={on ? 0 : -1} aria-label={`Відкрити: ${p.title}, ${p.sector}`}>
              <div className="card-img" style={{ aspectRatio: p.ratio }} data-reveal-img>
                <img src={p.cover} alt="" loading="lazy" data-inner />
                <span className="card-no tech">П—{p.no}</span>
                <span className="card-open tech">Відкрити проєкт ↗</span>
              </div>
              <div className="card-meta" style={{ position: 'relative' }}>
                <h3>{p.title}</h3>
                <span className="tech">{p.year}</span>
                <span className="tech">{p.sector}</span>
                <span className="tech">{p.area}</span>
                <i className="card-line" />
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}

const dc = (v, n = 1) => v.toFixed(n).replace('.', ',');
const TYPE_LABEL = { kitchen: 'Кухня', living: 'Вітальня', bedroom: 'Спальня', bath: 'Ванна', other: 'Інше' };
function roomPalette(r) {
  const keys = [r.floor, r.wall];
  for (const [t, , , , over = {}] of r.items) { const m = over.mat || CATALOG[t]?.mat; if (m && !keys.includes(m) && MATERIALS[m] && !['lamp', 'leaf', 'glass'].includes(m)) keys.push(m); }
  return keys.slice(0, 6);
}

function Interiors() {
  const [f, setF] = useState('all');
  const open = (key) => { handoff.design = key; go('studio'); };
  const list = ROOM_DESIGNS.filter(r => f === 'all' || r.type === f);
  return (
    <section className="band" id="interiors">
      <div className="sec-head">
        <div className="sec-fit"><Fit text="Інтер’єри" tag="h2" data-title /></div>
        <div className="sec-sub">
          <h3>/ Дизайн кімнат <span className="mute">({ROOM_DESIGNS.length})</span></h3>
          <p>Готові кімнати від кухні до пральні — зі стінами, вікнами, меблями й матеріалами. Відкрийте будь-яку в студії та змініть під себе або поставте поруч зі своїм планом.</p>
          <div className="filters" role="group" aria-label="Тип кімнати">
            {ROOM_TYPES.map(([k, l]) => <button key={k} className={`chip ${f === k ? 'on' : ''}`} aria-pressed={f === k} onClick={() => setF(k)}>{l} <span className="mute">{k === 'all' ? ROOM_DESIGNS.length : ROOM_DESIGNS.filter(r => r.type === k).length}</span></button>)}
          </div>
        </div>
      </div>
      <div className="rooms-grid">
        {list.map((r, i) => (
          <button key={r.key} className="room-card" onClick={() => open(r.key)} data-cursor="ВІДКРИТИ" aria-label={`Відкрити в студії: ${r.name}`}>
            <div className="room-img">
              <img src={`img/room/${r.key}.webp`} alt="" loading="lazy" />
              <span className="card-no tech">К—{String(ROOM_DESIGNS.indexOf(r) + 1).padStart(2, '0')}</span>
              <span className="card-open tech">Відкрити в студії ↗</span>
            </div>
            <div className="room-meta">
              <h3>{r.name}</h3>
              <span className="tech mute">{TYPE_LABEL[r.type]}</span>
              <span className="room-style">{r.style}</span>
              <span className="tech">{dc(r.w * r.d)} м²</span>
              <span className="room-pal" aria-label="Палітра матеріалів">{roomPalette(r).map(m => <i key={m} title={MATERIALS[m].name} style={{ background: MATERIALS[m].swatch }} />)}</span>
              <span className="tech mute">{dc(r.w)} × {dc(r.d)} м</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

// desktop positions for floating plates around the title (% of stage)
const FL = [
  { l: 6, t: 9, w: 17, r: '16/10', s: 1.2 }, { l: 70, t: 6, w: 13, r: '4/5', s: -0.6 }, { l: 79, t: 46, w: 16, r: '3/4', s: 1.6 },
  { l: 3, t: 55, w: 13, r: '4/5', s: -1.0 }, { l: 38, t: 70, w: 11, r: '1/1', s: 0.8 }, { l: 23, t: 30, w: 9, r: '4/5', s: -1.4 }, { l: 57, t: 74, w: 15, r: '16/10', s: 1.0 },
];

function Sectors() {
  const [focus, setFocus] = useState(-1);
  const prev = useRef(null);
  const fine = !isTouch();
  useEffect(() => {
    if (!fine || !prev.current) return;
    const xTo = gsap.quickTo(prev.current, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(prev.current, 'y', { duration: 0.6, ease: 'power3' });
    const mv = (e) => { xTo(e.clientX); yTo(e.clientY); };
    window.addEventListener('pointermove', mv, { passive: true });
    return () => window.removeEventListener('pointermove', mv);
  }, [fine]);
  return (
    <section className={`band sectors ${focus >= 0 ? 'focus' : ''}`} id="sectors" style={{ paddingTop: 40 }}>
      <div className="sectors-stage" data-sectors>
        <div className="sectors-title"><span className="tech">( Сім напрямів роботи )</span><h2>Сектори</h2></div>
        <div className="fl-wrap">
          {SECTORS.map((s, i) => (
            <a key={s.name} href={s.to} className={`fl ${focus === i ? 'on' : ''}`} data-depth={FL[i].s} data-cursor="ДИВИТИСЬ"
              style={{ left: `${FL[i].l}%`, top: `${FL[i].t}%`, width: `${FL[i].w}%`, aspectRatio: FL[i].r }}
              onPointerEnter={() => setFocus(i)} onPointerLeave={() => setFocus(-1)}>
              <img src={s.img} alt={s.name} loading="lazy" />
              <figcaption className="tech">{String(i + 1).padStart(2, '0')} {s.name}</figcaption>
            </a>
          ))}
        </div>
      </div>
      <div className="sector-list">
        <div className="sector-k tech mute">(Перелік секторів)<br />Наведіть, щоб підсвітити зображення</div>
        <ol>
          {SECTORS.map((s, i) => (
            <li key={s.name}>
              <a href={s.to} className={focus === i ? 'on' : ''} onPointerEnter={() => setFocus(i)} onPointerLeave={() => setFocus(-1)} onFocus={() => setFocus(i)} onBlur={() => setFocus(-1)} data-cursor="ДИВИТИСЬ">
                <span className="tech mute">({String(i + 1).padStart(2, '0')})</span>
                <b>{s.name}</b>
                <span>{s.short}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
      {fine && (
        <div ref={prev} aria-hidden="true" style={{ position: 'fixed', left: 0, top: 0, width: 260, height: 180, marginLeft: 24, marginTop: -90, pointerEvents: 'none', zIndex: 50, overflow: 'hidden', opacity: focus >= 0 ? 1 : 0, transform: 'translate(-999px,-999px)', transition: 'opacity .3s', background: '#111' }}>
          {SECTORS.map((s, i) => <img key={s.name} src={s.img} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: focus === i ? 1 : 0, transition: 'opacity .3s' }} />)}
        </div>
      )}
    </section>
  );
}

function Materials() {
  const track = useRef(null);
  const nudge = (d) => { const el = track.current; const card = el.querySelector('.mat'); el.scrollBy({ left: d * (card.clientWidth + 20), behavior: 'smooth' }); };
  return (
    <section className="band" id="materials">
      <div className="mats-head">
        <h2 data-title>Матеріали</h2>
        <div style={{ display: 'grid', gap: 14, justifyItems: 'end' }}>
          <span className="tech mute">Бібліотека · {MATERIAL_CARDS.length} поверхонь</span>
          <div className="mats-nav"><button className="round" aria-label="Попередні матеріали" onClick={() => nudge(-1)}>←</button><button className="round" aria-label="Наступні матеріали" onClick={() => nudge(1)}>→</button></div>
        </div>
      </div>
      <div className="mats" ref={track} tabIndex={0} aria-label="Бібліотека матеріалів" onKeyDown={(e) => { if (e.key === 'ArrowRight') nudge(1); if (e.key === 'ArrowLeft') nudge(-1); }}>
        {MATERIAL_CARDS.map((m, i) => (
          <article className="mat" key={m.key}>
            <div className="mat-img"><img src={m.img} alt={`${m.name}, зразок`} loading="lazy" /><span className="card-no tech">М—{String(i + 1).padStart(2, '0')}</span></div>
            <h3>{m.name}</h3>
            <dl>
              <dt>Обробка</dt><dd>{m.finish}</dd>
              <dt>Щільність</dt><dd>{m.density} кг/м³</dd>
              <dt>λ</dt><dd>{m.lambda} Вт/(м·К)</dd>
            </dl>
            <p>{m.note}</p>
          </article>
        ))}
      </div>
      <p className="foot-note">Щільність і теплопровідність — типові довідкові значення; у конкретних продуктів вони відрізняються.</p>
    </section>
  );
}

function Core() {
  const svg = useMemo(() => { const p = fromSpec(TEMPLATE_SPECS['brutalist-villa']); p.items = p.items.filter(i => !['pool', 'tree', 'monolith'].includes(i.type)); return planSVG(p, { W: 800, H: 600, pad: 56 }); }, []);
  return (
    <section className="band" id="core">
      <div className="core">
        <div className="core-left">
          <span className="tech mute">(Ядро) Робочий простір</span>
          <h2 data-title>Ядро</h2>
          <p>Студія, що стоїть за кожним проєктом. Один план живить і 2D-креслення, і живу 3D-модель: зсунули стіну — зсунулася тінь.</p>
          <ol className="core-steps">
            {[['Креслення', 'Стіни прив’язуються до сітки, кінців і прямих кутів. Кімнати показують свою площу.'], ['Прорізи', 'Двері й вікна прорізають стіну і на плані, і в 3D.'], ['Наповнення', '72 об’єкти в домі та довкола нього: меблі, авто, перголи, дерева, газон і плитка, а ще 15 готових наборів і 16 дизайнів кімнат.'], ['Світло', 'Задайте годину — рендер уточнюється, поки ви дивитеся.']].map(([b, p], i) => (
              <li key={b}><span className="tech mute">{String(i + 1).padStart(2, '0')}</span><div><b>{b}</b><p>{p}</p></div></li>
            ))}
          </ol>
          <div><a className="pill solid" href="#studio" data-cursor="ВІДКРИТИ">Відкрити студію ↗</a></div>
        </div>
        <div className="core-right">
          <div className="core-plan" data-plan><div dangerouslySetInnerHTML={{ __html: svg }} style={{ position: 'absolute', inset: 0 }} /><span className="tech mute" style={{ position: 'absolute', left: 12, top: 10 }}>План · Бруталістська вілла, перший поверх · 1:200</span></div>
          <div className="core-render" data-reveal-img><img src="img/studio-shot.webp" alt="Студія: 2D-план поруч із живою 3D-моделлю та панеллю властивостей" loading="lazy" data-inner /></div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer" id="contact">
      <div className="footer-grid">
        <div className="footer-cta">
          <h2>Почніть<br />з однієї стіни.</h2>
          <a className="pill solid" href="#studio" data-cursor="ВІДКРИТИ">Відкрити студію ↗</a>
        </div>
        <div className="footer-col"><span className="tech">Студія</span><a href="#labs">Лабораторія</a><a href="#sectors">Сектори</a><a href="#materials">Матеріали</a><a href="#core">Ядро</a></div>
        <div className="footer-col"><span className="tech">Проєкти</span>{PROJECTS.slice(0, 4).map(p => <a key={p.slug} href={`#project-${p.slug}`}>{p.title}</a>)}</div>
        <div className="footer-col"><span className="tech">Контакти</span><span>hello@concrete.studio</span><span>+380 00 000 00 00</span><span className="mute" style={{ fontSize: 13 }}>Контакти-приклад</span></div>
      </div>
      <div className="footer-word"><Fit text="Бетон" aria-hidden="true" /></div>
      <div className="footer-base tech"><span>© 2026 Concrete Studio</span><span>Концептуальні дослідження; цифри — проєктні</span><a href="#top" onClick={(e) => { e.preventDefault(); window.__lenis ? window.__lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Нагору ↑</a></div>
    </footer>
  );
}

export default function Home({ section, ready }) {
  const root = useRef(null);
  const lenisRef = useRef(null);
  const arrived = useRef(false);

  useLayoutEffect(() => {
    if (!ready) return;
    const still = reduced();
    const lenis = !isTouch() && !still ? new Lenis({ lerp: 0.09, wheelMultiplier: 1 }) : null;
    let tick;
    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      tick = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    lenisRef.current = lenis;
    window.__lenis = lenis;
    const ctx = gsap.context(() => {
      if (still) return;
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from('.hero [data-line]', { scaleX: 0, transformOrigin: 'left', duration: 1.4 }, 0)
        .from('.hero .hero-word1 .ch', { yPercent: 105, duration: 1.4, stagger: 0.06 }, 0.05)
        .from('.hero .hero-word2 .ch', { yPercent: 105, duration: 1.4, stagger: 0.035 }, 0.2)
        .from('.hero .hero-obj', { opacity: 0, scale: 0.92, duration: 1.8 }, 0.4)
        .from('.hero [data-fade]', { opacity: 0, y: 20, duration: 1.2, stagger: 0.08 }, 0.7);
      gsap.utils.toArray('.hero-plate').forEach((el, i) => {
        tl.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0.35 + i * 0.12);
        tl.from(el.querySelector('img'), { scale: 1.4, duration: 2.2 }, 0.35 + i * 0.12);
      });
      // section titles slide up
      gsap.utils.toArray('[data-title]').forEach(el => gsap.from(el, { yPercent: 40, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
      gsap.utils.toArray('.band [data-fade]').forEach(el => gsap.from(el, { y: 24, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));
      // image reveals and inner parallax
      gsap.utils.toArray('.band [data-reveal-img]').forEach(el => {
        gsap.from(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 88%' } });
        const img = el.querySelector('[data-inner]');
        if (img) gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      gsap.utils.toArray('[data-speed]').forEach(el => gsap.to(el, { yPercent: -12 * parseFloat(el.dataset.speed), ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } }));
      // statement words light up with scroll
      const words = gsap.utils.toArray('[data-words] .w');
      gsap.fromTo(words, { opacity: 0.16 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '[data-words]', start: 'top 80%', end: 'bottom 45%', scrub: true } });
      // sectors: plates drift at different depths
      const mm = gsap.matchMedia();
      mm.add('(min-width: 761px)', () => {
        gsap.utils.toArray('.fl').forEach(el => gsap.fromTo(el, { yPercent: 30 * parseFloat(el.dataset.depth) }, { yPercent: -30 * parseFloat(el.dataset.depth), ease: 'none', scrollTrigger: { trigger: '[data-sectors]', start: 'top bottom', end: 'bottom top', scrub: true } }));
        gsap.from('.sectors-title h2', { letterSpacing: '0.05em', opacity: 0, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: '[data-sectors]', start: 'top 70%' } });
      });
      gsap.from('[data-plan]', { clipPath: 'inset(0% 100% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '[data-plan]', start: 'top 85%', end: 'top 30%', scrub: true } });
      gsap.from('.footer-word .ch', { yPercent: 100, stagger: 0.04, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.footer-word', start: 'top 95%' } });
    }, root);
    // mouse parallax on floating sector plates
    const stage = root.current.querySelector('[data-sectors]');
    const plates = [...root.current.querySelectorAll('.fl')];
    const onMove = (e) => {
      if (innerWidth < 761) return;
      const r = stage.getBoundingClientRect();
      const mx = (e.clientX - r.left) / r.width - 0.5, my = (e.clientY - r.top) / r.height - 0.5;
      plates.forEach(p => gsap.to(p, { x: mx * 40 * parseFloat(p.dataset.depth), y: my * 30 * parseFloat(p.dataset.depth), duration: 1.2, ease: 'power3.out', overwrite: 'auto' }));
    };
    if (!still) stage.addEventListener('pointermove', onMove);
    ScrollTrigger.refresh();
    return () => { stage.removeEventListener('pointermove', onMove); ctx.revert(); if (tick) gsap.ticker.remove(tick); lenis?.destroy(); window.__lenis = null; };
  }, [ready]);

  // scroll to a section named in the hash
  useEffect(() => {
    if (!ready) return;
    const el = section && document.getElementById(section);
    if (!el) { arrived.current = true; return; }
    const t = setTimeout(() => {
      ScrollTrigger.refresh();
      const jump = !arrived.current || reduced();
      arrived.current = true;
      if (lenisRef.current) { lenisRef.current.resize(); lenisRef.current.scrollTo(el, jump ? { offset: -8, immediate: true, force: true } : { offset: -8, duration: 1.6 }); }
      else el.scrollIntoView({ behavior: jump ? 'auto' : 'smooth' });
    }, 140);
    return () => clearTimeout(t);
  }, [section, ready]);

  return (
    <main ref={root}>
      <Hero />
      <Marquee />
      <About />
      <Labs />
      <Interiors />
      <Sectors />
      <Materials />
      <Core />
      <Footer />
    </main>
  );
}
