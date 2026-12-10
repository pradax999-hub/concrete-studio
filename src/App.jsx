import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useHash, parseRoute, isTouch } from './lib/hooks.js';
import Cursor from './components/Cursor.jsx';
import Loader from './components/Loader.jsx';
import { Nav, Menu } from './components/Nav.jsx';
import Home from './pages/Home.jsx';
import { projectBySlug } from './data/content.js';

const Project = lazy(() => import('./pages/Project.jsx'));
const Studio = lazy(() => import('./studio/Studio.jsx'));

const label = (r) => (r.page === 'project' ? projectBySlug[r.slug]?.title || 'Проєкт' : r.page === 'studio' ? 'Студія' : 'Головна');
const key = (r) => (r.page === 'project' ? `p-${r.slug}` : r.page);

export default function App() {
  const hash = useHash();
  const route = parseRoute(hash);
  const [shown, setShown] = useState(route);
  const [loading, setLoading] = useState(route.page === 'home');
  const [curtain, setCurtain] = useState(null);
  const [menu, setMenu] = useState(false);
  const pending = useRef(null);
  const fine = !isTouch();

  // Page changes run behind a curtain; section hashes on the home page just scroll.
  useEffect(() => {
    const r = parseRoute(hash);
    if (key(r) === key(shown)) { if (r.page === 'home') setShown(r); return; }
    pending.current = r;
    setCurtain(label(r));
  }, [hash]);

  const covered = () => {
    const r = pending.current;
    if (!r) return;
    pending.current = null;
    setShown(r);
    window.scrollTo(0, 0);
    setTimeout(() => setCurtain(null), 380);
  };

  useEffect(() => { setMenu(false); }, [hash]);
  useEffect(() => { document.title = shown.page === 'home' ? 'Concrete Studio' : `${label(shown)} · Concrete Studio`; }, [shown]);

  const page = shown.page === 'project' && projectBySlug[shown.slug]
    ? <Project key={shown.slug} slug={shown.slug} />
    : shown.page === 'studio' ? <Studio /> : <Home section={shown.section} ready={!loading} />;

  return (
    <>
      {fine && shown.page !== 'studio' && <Cursor />}
      {shown.page === 'home' && <><Nav open={menu} setOpen={setMenu} active={shown.section} /><Menu open={menu} setOpen={setMenu} /></>}
      <Suspense fallback={<div className="pv-loading tech mute">Завантаження</div>}>{page}</Suspense>
      <AnimatePresence>{loading && <Loader key="ld" assets={['img/concrete-residence-cover.webp', 'img/brutalist-villa-detail.webp', 'img/brutalist-villa-cover.webp']} onDone={() => setLoading(false)} />}</AnimatePresence>
      <AnimatePresence>
        {curtain && (
          <motion.div key="cur" className="curtain" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }} onAnimationComplete={(d) => { if (d.y === 0) covered(); }}>
            <motion.span initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.5 }}>{curtain}</motion.span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
