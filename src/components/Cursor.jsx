import { useEffect, useRef } from 'react';

// Dot + trailing ring. Reads data-cursor="LABEL" from hovered elements.
export default function Cursor() {
  const ref = useRef(null), ring = useRef(null), dot = useRef(null), label = useRef(null);
  useEffect(() => {
    document.documentElement.classList.add('has-cursor');
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, raf;
    const move = (e) => {
      x = e.clientX; y = e.clientY;
      const t = e.target.closest?.('[data-cursor], a, button, input, select, [role=button]');
      const el = ref.current;
      if (!el) return;
      const lab = t?.getAttribute?.('data-cursor');
      el.classList.toggle('is-label', !!lab);
      el.classList.toggle('is-link', !lab && !!t);
      if (lab) label.current.textContent = lab;
      el.classList.remove('is-hidden');
    };
    const leave = () => ref.current?.classList.add('is-hidden');
    const loop = () => {
      if (!dot.current || !ring.current) return;
      rx += (x - rx) * 0.16; ry += (y - ry) * 0.16;
      dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    loop();
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); document.removeEventListener('pointerleave', leave); document.documentElement.classList.remove('has-cursor'); };
  }, []);
  return (
    <div className="cursor is-hidden" ref={ref} aria-hidden="true">
      <div className="cursor-ring" ref={ring}><span className="cursor-label" ref={label} /></div>
      <div className="cursor-dot" ref={dot} />
    </div>
  );
}
