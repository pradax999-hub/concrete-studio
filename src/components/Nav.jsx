import { AnimatePresence, motion } from 'framer-motion';
import { useClock } from '../lib/hooks.js';

const LINKS = [['labs', 'Лабораторія', '08'], ['interiors', 'Інтер’єри', '16'], ['sectors', 'Сектори', '07'], ['materials', 'Матеріали', '08'], ['core', 'Ядро', null]];

export function Nav({ open, setOpen, active }) {
  const time = useClock();
  return (
    <header className="nav">
      <a href="#" className="nav-logo" data-cursor="ГОЛОВНА" onClick={() => setOpen(false)}>Concrete <small>Studio</small></a>
      <nav className="nav-links tech" aria-label="Розділи">
        {LINKS.map(([h, l, n]) => <a key={h} href={`#${h}`} className={active === h ? 'on' : ''}>{l}{n && <sup>({n})</sup>}</a>)}
      </nav>
      <div className="nav-right">
        <span className="tech nav-time" aria-label="Місцевий час">{time}</span>
        <a href="#studio" className="pill" data-cursor="ВІДКРИТИ">Відкрити студію ↗</a>
        <button className={`burger ${open ? 'open' : ''}`} aria-label={open ? 'Закрити меню' : 'Відкрити меню'} aria-expanded={open} onClick={() => setOpen(!open)}><span><i /><i /></span></button>
      </div>
    </header>
  );
}

const ITEMS = [['', 'Головна'], ['labs', 'Лабораторія'], ['interiors', 'Інтер’єри'], ['sectors', 'Сектори'], ['materials', 'Матеріали'], ['core', 'Ядро'], ['studio', 'Студія']];

export function Menu({ open, setOpen }) {
  const time = useClock();
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="menu" initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ clipPath: 'inset(0 0 100% 0)' }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}>
          <nav className="menu-list" aria-label="Меню">
            {ITEMS.map(([h, l], i) => (
              <a key={l} href={`#${h}`} className="menu-item" onClick={() => setOpen(false)}>
                <motion.span initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }} transition={{ duration: 0.8, delay: 0.15 + i * 0.05, ease: [0.22, 1, 0.36, 1] }} style={{ display: 'flex', gap: 16, alignItems: 'baseline' }}>
                  <small className="tech">({String(i + 1).padStart(2, '0')})</small><b>{l}</b>
                </motion.span>
              </a>
            ))}
          </nav>
          <div className="menu-foot tech"><span>Місцевий час {time}</span><span>Концептуальні дослідження · 2026</span></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
