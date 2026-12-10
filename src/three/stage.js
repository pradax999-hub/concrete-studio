// Stage: renderer, sky, sun, study modes, section cut and progressive accumulation.
// While the camera moves it renders one frame per tick; once it rests it keeps
// adding jittered samples (soft sun, shadowed sky dome, anti-aliasing) and fades
// the converged image in. The same class renders the offline imagery.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getMaterials, getModeMaterials } from './materials.js';

const FS_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const ACC_FRAG = `
uniform sampler2D tPrev; uniform sampler2D tNew; uniform float uW; varying vec2 vUv;
void main(){ vec4 a = texture2D(tPrev, vUv); vec4 b = texture2D(tNew, vUv); gl_FragColor = mix(a, b, uW); }`;

const GRADE_FRAG = `
uniform sampler2D tLive; uniform sampler2D tAcc; uniform float uMix;
uniform float uExposure; uniform float uSat; uniform float uContrast; uniform float uVignette; uniform float uGrain;
uniform float uSeed; uniform vec2 uRes; uniform float uAlpha;
varying vec2 vUv;
vec3 aces(vec3 x){ const float a=2.51; const float b=0.03; const float c=2.43; const float d=0.59; const float e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0); }
vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32+uSeed); return fract(p.x*p.y); }
void main(){
  vec4 L = texture2D(tLive, vUv); vec4 A = texture2D(tAcc, vUv);
  vec4 C = mix(L, A, uMix);
  float alpha = mix(1.0, clamp(C.a, 0.0, 1.0), uAlpha);
  vec3 c = C.rgb / max(alpha, 0.001);
  c *= uExposure;
  c = aces(c);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c = toSRGB(c);
  c = clamp((c - 0.5) * uContrast + 0.5, 0.0, 1.0);
  // split tone: cool shadows, warm highlights, faint
  float sl = dot(c, vec3(0.333));
  c += vec3(-0.006, 0.0, 0.01) * (1.0 - sl) + vec3(0.012, 0.006, -0.006) * sl;
  vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
  c *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(q));
  c += (hash(vUv * uRes) - 0.5) * uGrain;
  gl_FragColor = vec4(c * alpha, alpha);
}`;

const SKY_VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`;
const SKY_FRAG = `
uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBottom; uniform vec3 uSunDir; uniform vec3 uSunCol; varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 c = h > 0.0 ? mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55)) : mix(uHorizon, uBottom, pow(clamp(-h * 4.0, 0.0, 1.0), 0.6));
  float s = max(dot(d, uSunDir), 0.0);
  c += uSunCol * (pow(s, 24.0) * 0.35 + pow(s, 600.0) * 6.0);
  gl_FragColor = vec4(c, 1.0);
}`;

export function sunDirection(hour, rotate = 0) {
  const t = Math.min(1, Math.max(0, (hour - 6) / 14));
  const el = THREE.MathUtils.degToRad(Math.max(3, 58 * Math.sin(Math.PI * t)));
  const az = THREE.MathUtils.degToRad((12 - hour) * 15 + rotate);
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
}

function sunColor(dir) {
  const e = Math.max(0, dir.y);
  const warm = 1 - Math.min(1, e / 0.5);
  return new THREE.Color().setRGB(1.0, 0.93 - 0.18 * warm, 0.84 - 0.36 * warm);
}

const DEFAULT_SKY = { top: [0.035, 0.038, 0.042], horizon: [0.28, 0.27, 0.26], bottom: [0.05, 0.05, 0.05] };

export class Stage {
  constructor(canvas, opts = {}) {
    const mobile = typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 760);
    this.opts = {
      dpr: Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2),
      progressive: true,
      maxSamples: mobile ? 48 : 160,
      shadowSize: mobile ? 1024 : 2048,
      skyShadowSize: mobile ? 512 : 1024,
      transparent: false,
      controls: true,
      preserve: false,
      msaa: mobile ? 0 : 4,
      ...opts,
    };
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: this.opts.transparent, powerPreference: 'high-performance', preserveDrawingBuffer: this.opts.preserve });
    r.setPixelRatio(this.opts.dpr);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.localClippingEnabled = true;
    r.toneMapping = THREE.NoToneMapping;
    r.setClearColor(0x000000, this.opts.transparent ? 0 : 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 3000);
    this.camera.position.set(20, 12, 24);
    this.content = new THREE.Group();
    this.scene.add(this.content);

    this.grade = { exposure: 1.0, sat: 0.55, contrast: 1.1, vignette: 0.38, grain: 0.03 };
    this.sky = { ...DEFAULT_SKY };
    this.hour = 15; this.sunRotate = 0; this.skyIntensity = 1.4; this.sunIntensity = 3.2;

    // lights
    this.sun = new THREE.DirectionalLight(0xffffff, this.sunIntensity);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.opts.shadowSize, this.opts.shadowSize);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.skyLight = new THREE.DirectionalLight(0xdfe6ee, 0);
    this.skyLight.castShadow = true;
    this.skyLight.shadow.mapSize.set(this.opts.skyShadowSize, this.opts.skyShadowSize);
    this.skyLight.shadow.bias = -0.0008;
    this.skyLight.shadow.normalBias = 0.05;
    this.hemi = new THREE.HemisphereLight(0xc9d2dc, 0x2a2826, 0.9);
    this.scene.add(this.sun, this.sun.target, this.skyLight, this.skyLight.target, this.hemi);
    this.focus = new THREE.Sphere(new THREE.Vector3(), 20);

    // sky dome
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() } },
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), this.skyMat);
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -10;
    this.skyMesh.userData.system = true;
    if (!this.opts.transparent) this.scene.add(this.skyMesh);

    this.pmrem = new THREE.PMREMGenerator(r);
    this.envScene = new THREE.Scene();
    const envSky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), this.skyMat);
    this.envScene.add(envSky);
    this.envRT = null;

    // full-screen passes
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.accMat = new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: ACC_FRAG, uniforms: { tPrev: { value: null }, tNew: { value: null }, uW: { value: 1 } }, depthTest: false, depthWrite: false });
    this.gradeMat = new THREE.ShaderMaterial({
      vertexShader: FS_VERT, fragmentShader: GRADE_FRAG, depthTest: false, depthWrite: false, transparent: false,
      uniforms: { tLive: { value: null }, tAcc: { value: null }, uMix: { value: 0 }, uExposure: { value: 1 }, uSat: { value: 0.55 }, uContrast: { value: 1.1 }, uVignette: { value: 0.35 }, uGrain: { value: 0.03 }, uSeed: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uAlpha: { value: this.opts.transparent ? 1 : 0 } },
    });
    this.fsQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.gradeMat);
    this.fsScene = new THREE.Scene();
    this.fsScene.add(this.fsQuad);

    this.mode = 'render';
    this.sectionPlane = null;
    this.samples = 0;
    this.moving = true;
    this.lastMove = 0;
    this.needs = true;
    this.running = false;
    this.listeners = new Set();
    this.onFrame = null;

    if (this.opts.controls) {
      const c = this.controls = new OrbitControls(this.camera, canvas);
      c.enableDamping = true; c.dampingFactor = 0.08; c.rotateSpeed = 0.6; c.zoomSpeed = 0.8; c.panSpeed = 0.7;
      c.screenSpacePanning = true;
      c.addEventListener('change', () => this.touch());
    }

    this.applySky();
    this.resize();
    this._ro = new ResizeObserver(() => { this.resize(); });
    this._ro.observe(canvas.parentElement || canvas);
    this._vis = () => { if (document.hidden) this.stop(); else this.start(); };
    document.addEventListener('visibilitychange', this._vis);
  }

  makeTargets(w, h) {
    const o = { type: THREE.HalfFloatType, depthBuffer: true };
    this.disposeTargets();
    this.rtLive = new THREE.WebGLRenderTarget(w, h, { ...o, samples: this.opts.msaa });
    this.rtSample = new THREE.WebGLRenderTarget(w, h, { ...o });
    this.rtA = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
    this.rtB = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false });
  }
  disposeTargets() { for (const k of ['rtLive', 'rtSample', 'rtA', 'rtB']) this[k]?.dispose(); }

  resize(w, h) {
    const el = this.canvas.parentElement || this.canvas;
    w = w || el.clientWidth || 300; h = h || el.clientHeight || 200;
    if (w === this._w && h === this._h) return;
    this._w = w; this._h = h;
    this.renderer.setSize(w, h, !this.fixedSize);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const pw = Math.round(w * this.renderer.getPixelRatio()), ph = Math.round(h * this.renderer.getPixelRatio());
    this.makeTargets(pw, ph);
    this.gradeMat.uniforms.uRes.value.set(pw, ph);
    this.touch();
  }

  // Scene settings ---------------------------------------------------------
  setSky(sky = {}) { this.sky = { ...DEFAULT_SKY, ...sky }; this.applySky(); }
  setSun(hour, rotate = this.sunRotate) { this.hour = hour; this.sunRotate = rotate; this.applySky(); }
  setFog(density, color) {
    if (!density) { this.scene.fog = null; } else {
      const c = color ? new THREE.Color(...color) : new THREE.Color(...this.sky.horizon);
      this.scene.fog = new THREE.FogExp2(c, density);
    }
    this.touch();
  }
  setFocus(center, radius) { this.focus.center.copy(center); this.focus.radius = radius; this.applySky(); }

  applySky() {
    const dir = this.sunDir = sunDirection(this.hour, this.sunRotate);
    const col = sunColor(dir);
    const u = this.skyMat.uniforms;
    const dim = Math.min(1, Math.max(0.25, dir.y * 3));
    u.uTop.value.setRGB(...this.sky.top).multiplyScalar(0.5 + dim * 0.5);
    u.uHorizon.value.setRGB(...this.sky.horizon).multiplyScalar(0.6 + dim * 0.4);
    u.uBottom.value.setRGB(...this.sky.bottom);
    u.uSunDir.value.copy(dir);
    u.uSunCol.value.copy(col).multiplyScalar(this.sky.sun ?? 1);
    this.sun.color.copy(col);
    this.sun.intensity = this.sunIntensity * 1.8 * Math.min(1, Math.max(0.15, dir.y * 4));
    this.placeLight(this.sun, dir);
    if (this.scene.fog) this.scene.fog.color.copy(u.uHorizon.value);
    this.hemi.color.setRGB(...this.sky.horizon).lerp(new THREE.Color(0xd5dce4), 0.5);
    this.envDirty = true;
    this.touch();
  }

  placeLight(light, dir) {
    const f = this.focus;
    light.target.position.copy(f.center);
    light.position.copy(f.center).addScaledVector(dir, f.radius * 2.2);
    const cam = light.shadow.camera;
    cam.left = cam.bottom = -f.radius; cam.right = cam.top = f.radius;
    cam.near = 0.5; cam.far = f.radius * 4.5;
    cam.updateProjectionMatrix();
    light.target.updateMatrixWorld();
    light.updateMatrixWorld();
  }

  updateEnv() {
    if (!this.envDirty) return;
    this.envDirty = false;
    const old = this.envRT;
    this.envRT = this.pmrem.fromScene(this.envScene, 0.02);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = this.envIntensity ?? 0.45;
    old?.dispose();
  }

  // Content ----------------------------------------------------------------
  setContent(obj) {
    this.clearContent();
    this.content.add(obj);
    this.prepare(obj);
    this.touch();
  }
  clearContent() {
    for (const c of [...this.content.children]) {
      this.content.remove(c);
      c.traverse(o => { if (o.isMesh || o.isLineSegments) { if (!o.userData.sharedGeo) o.geometry?.dispose(); } });
    }
  }
  prepare(root) {
    root.traverse(o => {
      if (o.isMesh) {
        if (o.userData.original === undefined) o.userData.original = o.material;
        const g = o.material?.userData?.glass || o.material?.transparent;
        if (o.castShadow === false && o.userData.noShadow) { /* keep */ } else o.castShadow = !g && !o.userData.noShadow;
        o.receiveShadow = true;
      }
    });
    if (this.mode !== 'render') this.applyMode(root);
    if (this.sectionPlane) this.applySection(root);
  }

  // Study modes --------------------------------------------------------------
  setMode(mode) { this.mode = mode; this.applyMode(this.content); this.touch(); }
  applyMode(root) {
    const M = getModeMaterials();
    const mode = this.mode;
    root.traverse(o => {
      if (!o.isMesh || o.userData.system) return;
      const orig = o.userData.original ?? o.material;
      if (o.userData.edges) o.userData.edges.visible = mode === 'line' || mode === 'xray';
      if (mode === 'render') { o.material = orig; return; }
      const glass = orig?.userData?.glass;
      if (mode === 'clay') o.material = glass ? M.clayGlass : (orig?.userData?.emissive ? orig : M.clay);
      if (mode === 'line' || mode === 'xray') {
        o.material = mode === 'line' ? (glass ? M.ghost : M.ink) : M.ghost;
        if (!o.userData.edges && !o.userData.noEdges) {
          const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 28), M.line);
          e.userData.system = true;
          e.raycast = () => {};
          o.add(e);
          o.userData.edges = e;
        }
        if (o.userData.edges) o.userData.edges.material = mode === 'line' ? M.line : M.lineGhost;
      }
    });
    if (this.sectionPlane) this.applySection(root);
    this.hemi.visible = true;
    this.sun.castShadow = mode !== 'line' && mode !== 'xray';
  }

  // Horizontal section cut: keeps everything below y.
  setSection(y) {
    this.sectionPlane = y == null ? null : new THREE.Plane(new THREE.Vector3(0, -1, 0), y);
    this.applySection(this.content);
    this.touch();
  }
  applySection(root) {
    const planes = this.sectionPlane ? [this.sectionPlane] : [];
    const seen = new Set();
    root.traverse(o => {
      if ((o.isMesh || o.isLineSegments) && !o.userData.system) {
        const mats = [o.material, o.userData.original, o.userData.edges?.material].flat().filter(Boolean);
        for (const m of mats) { if (seen.has(m)) continue; seen.add(m); m.clippingPlanes = planes; m.clipShadows = true; m.side = planes.length && !m.userData.glass && !m.isLineBasicMaterial ? THREE.DoubleSide : (m.userData.side ?? THREE.FrontSide); m.needsUpdate = true; }
      }
    });
    const M = getModeMaterials();
    for (const m of Object.values(M)) { m.clippingPlanes = planes; m.needsUpdate = true; }
  }

  // Loop -----------------------------------------------------------------------
  touch() { this.samples = 0; this.needs = true; this.lastMove = performance.now(); }
  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      this.tick();
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  tick() {
    this.controls?.update();
    if (this.onFrame) this.onFrame();
    const now = performance.now();
    const resting = now - this.lastMove > 160;
    if (!resting || !this.opts.progressive) {
      if (this.needs || this.animated) { this.renderLive(); this.needs = false; }
      return;
    }
    if (this.samples < this.opts.maxSamples) {
      if (this.samples === 0 && this.needs) this.renderLive();
      this.needs = false;
      const per = this.opts.samplesPerFrame || 1;
      for (let i = 0; i < per && this.samples < this.opts.maxSamples; i++) this.accumulate();
      this.present(Math.min(1, this.samples / 10));
    }
  }

  // one plain frame: sun + hemisphere ambient, no jitter
  renderLive() {
    this.updateEnv();
    this.camera.clearViewOffset();
    this.skyLight.intensity = 0;
    this.skyLight.castShadow = false;
    this.hemi.intensity = this.skyIntensity * 0.42;
    this.placeLight(this.sun, this.sunDir);
    const r = this.renderer;
    r.setRenderTarget(this.rtLive);
    r.clear();
    r.render(this.scene, this.camera);
    r.setRenderTarget(null);
    this.samples = 0;
    this.present(0);
  }

  // one jittered sample folded into the running average
  accumulate() {
    this.updateEnv();
    const r = this.renderer;
    const n = this.samples;
    const pw = this.rtSample.width, ph = this.rtSample.height;
    // sub-pixel jitter
    const jx = Math.random() - 0.5, jy = Math.random() - 0.5;
    this.camera.setViewOffset(pw, ph, jx, jy, pw, ph);
    // soft sun: jitter direction within a small cone
    const d = this.sunDir.clone();
    const t1 = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0.001)).normalize();
    const t2 = new THREE.Vector3().crossVectors(d, t1).normalize();
    const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 0.045;
    d.addScaledVector(t1, Math.cos(a) * rr).addScaledVector(t2, Math.sin(a) * rr).normalize();
    this.placeLight(this.sun, d);
    // sky dome sample, cosine weighted, kept above 8 degrees
    const u1 = Math.random(), u2 = Math.random();
    const rad = Math.sqrt(u1) * Math.cos(THREE.MathUtils.degToRad(8)), phi = 2 * Math.PI * u2;
    const sd = new THREE.Vector3(rad * Math.cos(phi), Math.sqrt(Math.max(0.02, 1 - rad * rad)), rad * Math.sin(phi)).normalize();
    this.skyLight.castShadow = this.mode !== 'line' && this.mode !== 'xray';
    this.skyLight.intensity = this.skyIntensity * 0.95;
    this.skyLight.color.copy(this.hemi.color);
    this.placeLight(this.skyLight, sd);
    this.hemi.intensity = this.skyIntensity * 0.07;

    r.setRenderTarget(this.rtSample);
    r.clear();
    r.render(this.scene, this.camera);

    const src = n % 2 === 0 ? this.rtA : this.rtB;
    const dst = n % 2 === 0 ? this.rtB : this.rtA;
    this.accMat.uniforms.tPrev.value = src.texture;
    this.accMat.uniforms.tNew.value = this.rtSample.texture;
    this.accMat.uniforms.uW.value = 1 / (n + 1);
    this.fsQuad.material = this.accMat;
    r.setRenderTarget(dst);
    r.render(this.fsScene, this.fsCam);
    r.setRenderTarget(null);
    this.accTex = dst.texture;
    this.samples = n + 1;
    this.camera.clearViewOffset();
  }

  present(mix) {
    const g = this.gradeMat.uniforms;
    g.tLive.value = this.rtLive.texture;
    g.tAcc.value = this.accTex || this.rtLive.texture;
    g.uMix.value = this.samples > 0 ? mix : 0;
    g.uExposure.value = this.grade.exposure;
    g.uSat.value = this.grade.sat;
    g.uContrast.value = this.grade.contrast;
    g.uVignette.value = this.grade.vignette;
    g.uGrain.value = this.grade.grain;
    g.uSeed.value = 0.37;
    this.fsQuad.material = this.gradeMat;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.fsScene, this.fsCam);
    for (const fn of this.listeners) fn(this);
  }

  // Offline still: full accumulation, returns a data URL.
  renderStill(samples = 128, type = 'image/webp', quality = 0.86) {
    this.renderLive();
    for (let i = 0; i < samples; i++) this.accumulate();
    this.present(1);
    return this.canvas.toDataURL(type, quality);
  }

  // Camera ---------------------------------------------------------------------
  setView(pos, target, fov) {
    this.camera.position.set(...pos);
    if (fov) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    if (this.controls) { this.controls.target.set(...target); this.controls.update(); }
    else this.camera.lookAt(...target);
    this.touch();
  }

  tweenView(pos, target, fov, ms = 1100) {
    const c = this.camera, ctl = this.controls;
    const p0 = c.position.clone(), t0 = ctl ? ctl.target.clone() : new THREE.Vector3();
    const p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...target);
    const f0 = c.fov, f1 = fov || c.fov;
    const s = performance.now();
    const ease = x => 1 - Math.pow(1 - x, 4);
    cancelAnimationFrame(this._tw);
    const step = () => {
      const k = ease(Math.min(1, (performance.now() - s) / ms));
      c.position.lerpVectors(p0, p1, k);
      if (ctl) ctl.target.lerpVectors(t0, t1, k);
      c.fov = f0 + (f1 - f0) * k; c.updateProjectionMatrix();
      if (!ctl) c.lookAt(t1);
      this.touch();
      if (k < 1) this._tw = requestAnimationFrame(step);
    };
    step();
  }

  pick(clientX, clientY, filter) {
    const rect = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(v, this.camera);
    const hits = ray.intersectObjects(this.content.children, true);
    for (const h of hits) {
      if (this.sectionPlane && h.point.y > this.sectionPlane.constant) continue;
      let o = h.object;
      while (o && !(filter ? filter(o) : o.userData.ref || o.userData.info)) o = o.parent;
      if (o) return { object: o, point: h.point, hit: h };
    }
    return null;
  }

  rayGround(clientX, clientY, y = 0) {
    const rect = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(v, this.camera);
    const p = new THREE.Vector3();
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null;
  }

  snapshot(type = 'image/png') {
    this.present(this.samples > 0 ? Math.min(1, this.samples / 10) : 0);
    return this.canvas.toDataURL(type, 0.92);
  }

  dispose() {
    this.disposed = true;
    this.stop();
    cancelAnimationFrame(this._tw);
    this._ro?.disconnect();
    document.removeEventListener('visibilitychange', this._vis);
    this.controls?.dispose();
    this.clearContent();
    this.disposeTargets();
    this.envRT?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
  }
}

export { getMaterials };
