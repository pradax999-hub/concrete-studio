// Load a lab project into a Stage: content, sky, sun, fog, grade, orbit limits.
import * as THREE from 'three';
import { SCENES } from './projects.js';
import { getMaterials } from './materials.js';
import { makeKit } from './kit.js';

export function loadProject(stage, slug) {
  const def = SCENES[slug];
  const M = getMaterials();
  const k = makeKit(M);
  def.build(k);
  stage.setSky(def.sky);
  stage.skyIntensity = def.skyI ?? 1.3;
  stage.sunIntensity = def.sunI ?? 3.2;
  stage.envIntensity = def.envI ?? 0.45;
  stage.grade.exposure = def.exposure ?? 1.05;
  stage.setFocus(new THREE.Vector3(...def.focus.slice(0, 3)), def.focus[3]);
  stage.setFog(def.fog);
  stage.setSun(def.hour, def.sunRotate || 0);
  stage.setContent(k.root);
  const c = stage.controls;
  if (c && def.orbit) {
    c.minDistance = def.orbit.min; c.maxDistance = def.orbit.max; c.maxPolarAngle = def.orbit.maxPolar;
  }
  if (def.interior) {
    const lo = new THREE.Vector3(...def.interior.min), hi = new THREE.Vector3(...def.interior.max);
    stage.onFrame = () => { stage.camera.position.clamp(lo, hi); };
  } else stage.onFrame = null;
  return def;
}
