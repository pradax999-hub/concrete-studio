import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

// Counts real progress: fonts plus the first-screen images.
export default function Loader({ assets, onDone }) {
  const [p, setP] = useState(0);
  const shown = useRef(0);
  const [count, setCount] = useState(0);
  useEffect(() => {
    let done = 0;
    const total = assets.length + 1;
    const tick = () => { done++; setP(done / total); };
    (document.fonts?.ready || Promise.resolve()).then(tick);
    for (const src of assets) { const im = new Image(); im.onload = im.onerror = tick; im.src = src; }
    const t0 = performance.now();
    let raf;
    const loop = () => {
      shown.current += (Math.min(1, done / total) - shown.current) * 0.12;
      const v = Math.round(shown.current * 100);
      setCount(v);
      if (done >= total && v >= 99 && performance.now() - t0 > 1100) { setCount(100); setTimeout(onDone, 220); return; }
      raf = requestAnimationFrame(loop);
    };
    loop();
    const failsafe = setTimeout(onDone, 9000);
    return () => { cancelAnimationFrame(raf); clearTimeout(failsafe); };
  }, []);
  return (
    <motion.div className="loader" initial={{ y: 0 }} exit={{ y: '-100%', transition: { duration: 1.0, ease: [0.76, 0, 0.24, 1] } }}>
      <div className="loader-top tech"><span>Concrete Studio</span><span className="mute">Завантаження · {Math.round(p * 100)}%</span></div>
      <div className="loader-word">
        <motion.span initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>Сирий матеріал,</motion.span><br />
        <motion.span className="mute" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}>точне світло.</motion.span>
      </div>
      <div className="loader-bottom">
        <div><div className="loader-bar"><i style={{ transform: `scaleX(${count / 100})` }} /></div><span className="tech mute">Архітектура · Інтер’єри · Ландшафти · Лабораторія</span></div>
        <div className="loader-count">{String(count).padStart(3, '0')}</div>
      </div>
    </motion.div>
  );
}
