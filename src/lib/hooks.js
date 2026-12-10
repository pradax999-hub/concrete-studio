import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';

// Hash routing: only plain #name values pass through the artifact viewer.
const subHash = (cb) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };
export const useHash = () => useSyncExternalStore(subHash, () => decodeURIComponent(location.hash.slice(1)), () => '');
export const go = (h) => { if (location.hash.slice(1) === h) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; };

export function parseRoute(h) {
  if (h.startsWith('project-')) return { page: 'project', slug: h.slice(8) };
  if (h === 'studio') return { page: 'studio' };
  return { page: 'home', section: h || null };
}

export const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useMedia(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const f = () => setM(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [q]);
  return m;
}

export function useClock() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => { const i = setInterval(() => setT(new Date()), 1000); return () => clearInterval(i); }, []);
  return t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

// Size a single line of display type so it spans its container exactly.
export function useFit(ref, deps = []) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const box = el.parentElement;
      el.style.fontSize = '100px';
      const w = el.scrollWidth;
      if (w) el.style.fontSize = `${(box.clientWidth / w) * 100 * 0.995}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, deps);
}

export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

// Hand-off from a project page to the studio.
export const handoff = { template: null, design: null };
