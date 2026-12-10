import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Stage } from '../three/stage.js';
import { getMaterials } from '../three/materials.js';
import { makeKit } from '../three/kit.js';
import { setTextureSize } from '../three/textures.js';
import { isTouch, reduced } from '../lib/hooks.js';

// A floating brutalist assembly, rendered live with a transparent background.
export default function HeroObject() {
  const wrap = useRef(null), cv = useRef(null);
  useEffect(() => {
    const touch = isTouch();
    setTextureSize(512);
    const st = new Stage(cv.current, { transparent: true, controls: false, progressive: false, shadowSize: touch ? 1024 : 2048, dpr: Math.min(devicePixelRatio, touch ? 1.5 : 1.75) });
    const M = getMaterials();
    const k = makeKit(M);
    const g = k.root;
    k.box('concrete', 3.2, 0.9, 2.2, 0, -1.6, 0);
    k.box('concrete', 5.2, 0.95, 1.3, 1.3, -0.7, 0.35);
    k.box('concreteDark', 0.36, 3.2, 1.8, -1.2, -1.6, -0.2);
    k.box('glass', 1.6, 0.95, 1.1, 1.7, -1.6, 0.3);
    k.box('concrete', 2.2, 0.5, 2.4, -0.3, 0.25, -0.1);
    k.box('steel', 0.04, 2.6, 0.04, 3.4, -2.9, 0.6);
    k.box('travertine', 1.1, 0.12, 1.1, 2.6, 0.25, 0.2);
    const pivot = new THREE.Group();
    g.position.set(-0.8, 0.6, 0);
    pivot.add(g);
    st.setSky({ top: [0.05, 0.05, 0.055], horizon: [0.32, 0.31, 0.3], bottom: [0.04, 0.04, 0.04] });
    st.skyIntensity = 0.9; st.sunIntensity = 3.6; st.envIntensity = 0.6;
    st.grade = { exposure: 1.15, sat: 0.4, contrast: 1.12, vignette: 0, grain: 0.02 };
    st.setFocus(new THREE.Vector3(0, 0, 0), 5);
    st.setSun(15.5, 30);
    st.setContent(pivot);
    st.setView([7.5, 3.4, 9.5], [0.2, -0.4, 0], 30);
    st.animated = true;
    let mx = 0, my = 0, tx = 0, ty = 0;
    const onMove = (e) => { tx = (e.clientX / innerWidth - 0.5); ty = (e.clientY / innerHeight - 0.5); };
    window.addEventListener('pointermove', onMove, { passive: true });
    const still = reduced();
    const t0 = performance.now();
    st.onFrame = () => {
      const t = (performance.now() - t0) / 1000;
      mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      pivot.rotation.y = (still ? 0.6 : t * 0.16) + mx * 0.5;
      pivot.rotation.x = my * 0.18;
      pivot.position.y = still ? 0 : Math.sin(t * 0.9) * 0.18;
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) st.start(); else st.stop(); });
    io.observe(wrap.current);
    return () => { io.disconnect(); window.removeEventListener('pointermove', onMove); st.dispose(); };
  }, []);
  return <div ref={wrap} style={{ position: 'absolute', inset: 0 }}><canvas ref={cv} aria-label="Бетонна композиція, що повільно обертається в повітрі" role="img" /></div>;
}
