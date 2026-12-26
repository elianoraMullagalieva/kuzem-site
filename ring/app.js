import * as THREE from 'three';
import { load, unzip, again } from './mesh.js?v=10';
import { VERT, SILVER_FRAG, EYE_FRAG, BACK_FRAG, GEM_VERT, GEM_FRAG, GROUND_VERT, GROUND_FRAG, SHADOW_FRAG } from './shaders.js?v=10';
const Q = new URLSearchParams(location.search), V3 = THREE.Vector3;
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const canvas = document.querySelector('#c');
const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot') });
gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.autoClear = false;
const OL = new THREE.Color(.0762, .0843, .0423); gl.setClearColor(OL, 1);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 5, 900);
// ---------- студия: пять софтбоксов, между ними темнота, она и рисует объём
const box = (c, w, h, e, col = [1, .97, .92], at = [0, 1, 0]) => { const C = new V3(...c), n = new V3(...at).sub(C).normalize(), u = new V3(0, 1, 0).cross(n).normalize(), v = n.clone().cross(u); return { C, U: u.multiplyScalar(w), V: v.multiplyScalar(h), E: new V3(...col).multiplyScalar(e) }; };
const LG = [box([-46, 60, 74], 28, 22, 5.4), box([88, 26, 14], 10, 36, 4.6, [1, .95, .88]), box([10, 84, -52], 46, 15, 4.2), box([-92, 12, -20], 7, 30, 2.2, [.97, 1, 1]), box([26, 44, 100], 13, 17, 2.4), box([-14, -3, 84], 34, 5, .1, [1, .96, .9])];
const U = {
  uSdf: { value: null }, uSdfMin: { value: new V3 }, uSdfSize: { value: new V3 }, uSdfAB: { value: new THREE.Vector2 },
  uRingInv: { value: new THREE.Matrix4 }, uDropInv: { value: new THREE.Matrix4 }, uRingRot: { value: new THREE.Matrix3 }, uCam: { value: new V3 },
  uGround: { value: -7.885 }, uSteps: { value: 26 }, uExpo: { value: +(Q.get('ev') || 1) }, uTex: { value: null }, uIris: { value: null }, uIris2: { value: null }, uMix: { value: 0 }, uDive: { value: 0 }, uPup: { value: 1.18 }, uSand: { value: +(Q.get('sand') || { 1: .35, 2: .75, 3: 1.1 }[Q.get('metal')] || .75) }, uM: { value: 0 }, uEyeR: { value: new THREE.Vector2 }, uEye: { value: new THREE.Vector4 },
  uLC: { value: LG.map(l => l.C) }, uLU: { value: LG.map(l => l.U) }, uLV: { value: LG.map(l => l.V) }, uLE: { value: LG.map(l => l.E) }
};
const mat = (vs, fs, extra = {}, o = {}) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs.replace('uniform float uExpo;', 'uniform float uExpo; uniform mat3 uModelRot;'), uniforms: { ...U, uIsDrop: { value: 0 }, uKind: { value: 0 }, uModelRot: { value: new THREE.Matrix3 }, ...extra }, ...o });
// ---------- загрузка
// сначала лёгкий набор, чтобы кольцо появилось сразу; подробная сетка и карта серебра приезжают следом
const TL = new THREE.TextureLoader(), tex = (u, opt) => again(() => new Promise((r, j) => TL.load(u, t => { Object.assign(t, opt); t.anisotropy = 8; r(t); }, null, j)));
const rep = { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping };
const [lite, sdf, silver, iris] = await Promise.all([load('assets/lite.kz'), unzip('assets/sdf.kz'), tex('assets/silver-1k.webp', rep), tex('assets/iris.webp', {})]), meta = lite.head.meta;
performance.mark('kuzem-data');
const t3 = new THREE.Data3DTexture(new Uint8Array(sdf), ...meta.dim); t3.format = THREE.RedFormat; t3.minFilter = t3.magFilter = THREE.LinearFilter; t3.unpackAlignment = 1; t3.needsUpdate = true;
U.uSdf.value = t3; const st = meta.step; U.uSdfMin.value.set(...meta.min).addScalar(-st / 2); U.uSdfSize.value.set(...meta.dim).multiplyScalar(st); U.uSdfAB.value.set(meta.a, meta.b);
U.uTex.value = silver; U.uIris.value = U.uIris2.value = iris; U.uEyeR.value.set(meta.eye.RS, meta.eye.RC); U.uEye.value.set(meta.eye.EX, meta.eye.EY, meta.eye.T, meta.eye.YA);
// ---------- сцена
const yaw = new THREE.Group, tilt = new THREE.Group, dropG = new THREE.Group; scene.add(yaw); yaw.add(tilt, dropG); tilt.rotation.x = -meta.tilt * Math.PI / 180;
const g = n => lite.geo[n], micro = +(Q.get('micro') || 1.25);
const add = (p, geo, m) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; p.add(o); return o; };
const ring = add(tilt, g('ring'), mat(VERT, SILVER_FRAG, { uMicro: { value: micro } }));
const eye = add(tilt, g('eye'), mat(VERT, EYE_FRAG, { uKind: { value: 1 } })); const back = add(tilt, g('eyeback'), mat(VERT, BACK_FRAG, { uKind: { value: 2 } }));
const drop = add(dropG, g('drop'), mat(VERT, SILVER_FRAG, { uMicro: { value: micro * .8 }, uIsDrop: { value: 1 } }));
const np = meta.gem.planes.length;
const gem = add(dropG, g('gem'), mat(GEM_VERT, GEM_FRAG.replaceAll('NP', String(np)), { uPl: { value: meta.gem.planes.map(p => new THREE.Vector4(...p)) }, uGemRot: { value: new THREE.Matrix3 }, uGemR: { value: meta.gem.r }, uBounce: { value: 6 } })); gem.position.set(...meta.gem.pos);
const ground = add(scene, new THREE.CircleGeometry(700, 64).rotateX(-Math.PI / 2), mat(GROUND_VERT, GROUND_FRAG, { uSh: { value: null }, uCard: { value: Q.has('piece') ? 1 : 0 } })); ground.position.y = U.uGround.value;
tilt.updateMatrix();
// та же формула разреза, что в shaders.js: точка подвеса капли едет вместе с веком
const warp = (p, m) => { const [x, y, z] = p, h = y - (1.1 - .045 * x - .0105 * x * x), t = Math.min(1, Math.max(0, (z - 2) / 6)), w = t * t * (3 - 2 * t), e = Math.exp(-h * h / 25); return new V3(x - m * .035 * x * Math.exp(-h * h / 6.25) * w, y + m * .8 * (1 - .4 * x * x / 158.8) * Math.tanh(h / 1.6) * (.5 + .5 * e) * w, z); };
const setForm = m => { U.uM.value = Math.abs(m) < 1e-4 ? 0 : m; dropG.position.copy(warp(meta.pivot, U.uM.value).applyMatrix4(tilt.matrix)); };
const pivot = new V3(...meta.pivot).applyMatrix4(tilt.matrix); setForm(+(Q.get('m') || 0));
const eyeP = new V3(meta.eye.EX, meta.eye.EY, meta.eye.YA).applyMatrix4(tilt.matrix), dropP = pivot.clone().add(new V3(0, -5.9, 1.2));
// ---------- накопление кадров: в покое картинка сходится до студийного сглаживания
const mk = (s, z = s > 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: s, depthBuffer: z, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
// A рисует движение (чёткость подбирается), F копит полную чёткость в покое
let A = mk(touch ? 2 : 4), F = mk(0, true), B0 = mk(0), B1 = mk(0); const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene, qg = new THREE.PlaneGeometry(2, 2);
const qv = 'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mixM = new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, k: { value: 1 } }, vertexShader: qv, fragmentShader: 'uniform sampler2D a,b;uniform float k;varying vec2 u;void main(){gl_FragColor=mix(texture2D(b,u),texture2D(a,u),k);}', depthTest: false });
const outM = new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, g: { value: null }, w: { value: 0 }, dp: { value: new THREE.Vector2 }, dr: { value: .01 }, da: { value: 0 }, dc: { value: new V3 }, ds: { value: 0 }, px: { value: new THREE.Vector2 }, asp: { value: 1 } }, vertexShader: qv, depthTest: false, fragmentShader: `uniform sampler2D a,b,g;uniform float w;uniform vec2 px;uniform float asp;uniform vec2 dp;uniform float dr,da;uniform vec3 dc;uniform float ds;varying vec2 u;
float r(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){ vec3 c=mix(texture2D(a,u).rgb,texture2D(b,u).rgb,w); if(dr>.002){ vec3 z=vec3(0.); float j=r(gl_FragCoord.xy); for(int i=0;i<20;i++) z+=texture2D(a,dp+(u-dp)*(1.-dr*(float(i)+j)/20.)).rgb; c=z/20.; } c+=texture2D(g,u).rgb*.22;
 vec2 q=(u-.5)*vec2(min(asp,1.4),1.); c*=1.-.38*smoothstep(.28,1.05,length(q)); 
 c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); vec3 lc=dc*(1.-.42*smoothstep(.1,1.05,length((u-.5)*vec2(min(asp,1.6),1.)))); c=mix(c,lc,da); c+=(r(gl_FragCoord.xy)-.5)/200.; gl_FragColor=vec4(c,1.);}` });
// свечение бликов считаем в маленьком холсте: на глаз то же самое, видеокарте в разы легче
const G = mk(0), glowM = new THREE.ShaderMaterial({ uniforms: { a: { value: null }, px: outM.uniforms.px }, vertexShader: qv, depthTest: false, fragmentShader: 'uniform sampler2D a;uniform vec2 px;varying vec2 u;void main(){vec3 bl=vec3(0.);for(int i=0;i<12;i++){float t=float(i)*2.39996;float d=sqrt(float(i)+.5)*3.2;bl+=max(texture2D(a,u+vec2(cos(t),sin(t))*d*px).rgb-.72,0.);}gl_FragColor=vec4(bl/12.,1.);}' }); outM.uniforms.g.value = G.texture;
const quad = new THREE.Mesh(qg, mixM); qs.add(quad); const pass = (m, t) => { if (m === outM) { glowM.uniforms.a.value = outM.uniforms.a.value; quad.material = glowM; gl.setRenderTarget(G); gl.render(qs, quadCam); } quad.material = m; gl.setRenderTarget(t); gl.render(qs, quadCam); };
// ---------- тень на столе
let H0 = mk(0), H1 = mk(0), hm = 0, hi = 0, hs = null; [H0, H1].forEach(t => t.setSize(touch ? 224 : 288, touch ? 224 : 288));
const shM = mat(qv, SHADOW_FRAG, { uPrev: { value: null }, uTurn: { value: 0 }, uK: { value: 1 } }, { depthTest: false });
function shade() {
  const s = [S.yaw, U.uM.value * .6, dropG.rotation.x * .5, dropG.rotation.z * .5], d = hs ? Math.max(...s.map((v, i) => Math.abs(v - hs[i]))) : 9;
  if (d > 1e-4) { hs = s; hm = 0; } else if (hm > 30) return;
  // большой скачок считаем заново, обычное движение сглаживаем по кадрам
  shM.uniforms.uK.value = d > .5 ? 1 : hm ? 1 / (hm + 4) : .34; hm++; hi++;
  shM.uniforms.uTurn.value = halton(hi % 64 + 1, 2); shM.uniforms.uPrev.value = H1.texture; const st = U.uSteps.value; U.uSteps.value = 24; pass(shM, H0); U.uSteps.value = st;
  [H0, H1] = [H1, H0]; ground.material.uniforms.uSh.value = H1.texture;
}
// ---------- управление
const rad = Math.PI / 180, S = { yaw: +(Q.get('yaw') ?? (calm ? -3.5 : -62)) * rad, el: +(Q.get('el') ?? (calm ? 20.6 : 25)) * rad, z: +(Q.get('z') ?? 0), vy: 0, ve: 0, vz: 0, f: Q.get('f') || 'ring', tz: null, tyaw: null, tel: null, mode: new V3 };
let W = 1, H = 1, dpr = 1, maxD = Math.min(devicePixelRatio || 1, Q.has('film') ? 3 : 2), n = 0, dirty = true, drag = false, idle = 0;
const levels = [1, .86, .74, .64, .55, .48]; let lv = touch ? 2 : maxD > 1.4 ? 4 : 1; /* в движении чёткость ниже, в покое кадр всегда дорисовывается до полной */ if (Q.has('lv')) lv = +Q.get('lv');
const res = () => { dpr = maxD * levels[lv]; A.setSize(Math.round(W * dpr), Math.round(H * dpr)); }; // чёткость меняем без пересоздания холста
function size() { if (!innerWidth || !innerHeight) return; W = innerWidth; H = innerHeight; dpr = maxD * levels[lv]; gl.setPixelRatio(maxD); gl.setSize(W, H, false); A.setSize(Math.round(W * dpr), Math.round(H * dpr)); [F, B0, B1].forEach(t => t.setSize(Math.round(W * maxD), Math.round(H * maxD))); G.setSize(Math.ceil(W / 2), Math.ceil(H / 2)); cam.aspect = W / H; outM.uniforms.px.value.set(1 / W, 1 / H); outM.uniforms.asp.value = W / H; n = 0; dirty = true; }
addEventListener('resize', size);
// короткое касание зрачка это вход, движение пальцем это вращение
let tap = null; const inPupil = e => { const h = window.KUZEM && KUZEM.hole, el = document.querySelector('#in'); return !!h && !!el && el.classList.contains('yes') && Math.hypot(e.clientX - h[0], e.clientY - h[1]) < Math.max(34, h[2] * 1.1); };
const pts = new Map; let pd = 0; const hint = document.querySelector('#hint');
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = true; tap = inPupil(e) && pts.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; S.vy = S.ve = 0; S.tyaw = S.tel = null; pd = 0; canvas.classList.add('g'); hint.classList.add('off'); });
canvas.addEventListener('pointermove', e => { if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 9) tap = null; const p = pts.get(e.pointerId); if (!p) { const o = inPupil(e); canvas.classList.toggle('inn', o); document.documentElement.classList.toggle('hov', o); return; } const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) { S.tz = null; S.z = clamp(S.z + (d - pd) / 260, 0, 1); } pd = d; dirty = true; return; }
  const k = (1 - .62 * S.z) * 5.4 / Math.min(W, 900); S.vy = dx * k * 60; S.ve = dy * k * 60 * .75; S.yaw += dx * k; S.el = clamp(S.el + dy * k * .75, 3 * rad, 84 * rad); lastMove = performance.now(); dirty = true; });
let lastMove = 0; const clamp = THREE.MathUtils.clamp, up = e => { pts.delete(e.pointerId); pd = 0; if (!pts.size) { drag = false; if (performance.now() - lastMove > 70) S.vy = S.ve = 0; canvas.classList.remove('g'); } };
canvas.addEventListener('pointerup', e => { const t = tap; tap = null; up(e); if (t && performance.now() - t[2] < 600) document.querySelector('#go').click(); }); canvas.addEventListener('pointercancel', up);
const inCard = Q.has('piece') && parent !== window; if (inCard) canvas.style.touchAction = 'pan-y';
canvas.addEventListener('wheel', e => { e.preventDefault(); if (inCard && !e.ctrlKey) { parent.postMessage({ kuzemWheel: e.deltaY * (e.deltaMode === 1 ? 16 : 1) }, location.origin); return; } S.tz = clamp((S.tz ?? S.z) - e.deltaY * (e.ctrlKey ? .008 : .0011), 0, 1); hint.classList.add('off'); }, { passive: false });
const near = a => { const t = Math.PI * 2; return a + Math.round((S.yaw - a) / t) * t; };
canvas.addEventListener('dblclick', () => { S.f = 'eye'; S.tz = S.z > .4 ? 0 : 1; });
// ---------- форма, цвет, своё фото
const FORMS = [-1, 0, 1], COLORS = ['iris', 'iris-amber', 'iris-green', 'iris-blue'], bank = { iris }; let form = null, fade = null, own = null;
const front = () => { if (Math.cos(S.yaw) < .5) { S.tyaw = near(-14 * rad); S.vy = 0; } if (S.el > 55 * rad || S.el < 12 * rad) { S.tel = 24 * rad; S.ve = 0; } dirty = true; };
const press = (q, b) => document.querySelectorAll(q).forEach(x => x.setAttribute('aria-pressed', x === b));
const color = (k, quick) => { const t = bank[k]; if (!t) return; if (fade) U.uIris.value = U.uIris2.value; U.uIris2.value = t; U.uMix.value = 0; fade = quick ? 1 : 0; if (quick) { U.uIris.value = t; fade = null; } dirty = true; };
const need = k => bank[k] ? Promise.resolve() : tex(`assets/${k}.webp`, {}).then(t => { gl.initTexture(t); bank[k] = t; });
document.querySelectorAll('[data-form]').forEach(b => b.addEventListener('click', () => { form = { from: U.uM.value, to: +b.dataset.form, t: 0 }; press('[data-form]', b); front(); }));
document.querySelectorAll('[data-color]').forEach(b => b.addEventListener('click', async () => { press('[data-color],#own', b); front(); const k = b.dataset.color; want = k; await need(k); if (want === k) color(k); })); let want = 'iris';
const ownB = document.querySelector('#own'); let ownUI = null;
ownB.addEventListener('click', async () => {
  const { open } = await import('./photo.js'); want = 'own'; front(); S.f = 'eye'; S.tz = .5; S.tyaw = near(-8 * rad); S.tel = 30 * rad; document.documentElement.classList.add('ph');
  open({ paint(cv, first) { if (!own) { own = new THREE.CanvasTexture(cv); own.anisotropy = 8; bank.own = own; } if (own.px !== cv.width) { own.dispose(); own.px = cv.width; } own.needsUpdate = true; if (first || U.uIris2.value !== own) color('own', !first); press('[data-color],#own', ownB); dirty = true; },
    thumb(u) { ownB.style.setProperty('--ph', `url(${u})`); ownB.classList.add('has'); }, close() { document.documentElement.classList.remove('ph'); S.tz = 0; dirty = true; ownB.focus({ preventScroll: true }); } });
});
addEventListener('keydown', e => { const s = .12; if (e.key === 'ArrowLeft') S.vy = -1.6; else if (e.key === 'ArrowRight') S.vy = 1.6; else if (e.key === 'ArrowUp') S.ve = .9; else if (e.key === 'ArrowDown') S.ve = -.9; else if (e.key === '+' || e.key === '=') S.tz = clamp((S.tz ?? S.z) + s, 0, 1); else if (e.key === '-') S.tz = clamp((S.tz ?? S.z) - s, 0, 1); });
// ---------- маятник капли
const D = { x: 0, z: 0, vx: 0, vz: 0, py: S.yaw, pv: 0 };
function swing(dt) { const v = (S.yaw - D.py) / dt; D.py = S.yaw; const acc = clamp((v - D.pv) / dt, -60, 60); D.pv = v; const w2 = 150, c = 3.1; const fx = -clamp(v * v, 0, 40) * .9, fz = acc * .28;
  const s = Math.max(1, Math.ceil(dt / .004)), h = dt / s; for (let i = 0; i < s; i++) { D.vx += (-w2 * D.x - c * D.vx + fx) * h; D.vz += (-w2 * D.z - c * D.vz - fz) * h; D.x = clamp(D.x + D.vx * h, -.5, .28); D.z = clamp(D.z + D.vz * h, -.55, .55); }
  dropG.rotation.set(D.x, 0, D.z); return Math.abs(D.x - fx / w2) + Math.abs(D.z) + (Math.abs(D.vx) + Math.abs(D.vz)) * .1 > 1e-3; }
// полёт: DV.k приближение (по логарифму), DV.c наведение, DV.y где в зрачке точка (в долях радиуса)
// влетаем прямо в зрачок: он растёт на весь экран, а внутри него уже следующая сцена (её показывает страница по KUZEM.hole)
let DV = null, DW = null; const DIVE = +(Q.get('dl') || 1.5), OPEN = .5, qn = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * q * (q * (6 * q - 15) + 10); };
const diveTo = (t, f) => { const q = Math.min(1, t / DIVE), a = qn(0, .6, t); S.yaw = f.y + (f.y1 - f.y) * a; S.el = f.e + (.5 - f.e) * a; U.uPup.value = f.p + (2.3 - f.p) * qn(0, 1, t); U.uDive.value = qn(0, .5, t); DV = { t, k: Math.pow(q, 2.1), c: qn(0, .85, t), y: 0 }; };
// x, y, r в пикселях: центр зрачка и его радиус на экране; show 0..1, tt время для дыхания
const dot = (x, y, r) => { const u = outM.uniforms, t = DV ? DV.t : 0; u.dp.value.set(x / W, 1 - y / H); u.dr.value = .16 * Math.pow(clamp((t - .5) / 1.2, 0, 1), 1.5); u.da.value = 0; KUZEM.hole = [x, y, r]; };
const foc = new V3(0, 1.1, 0), tgt = new V3, tmp = new V3; let fk = S.f === 'ring' ? 0 : 1, fw = new V3().copy(S.f === 'drop' ? dropP : eyeP);
function place(dt) {
  const want = S.f === 'drop' ? dropP : eyeP; fw.lerp(want, dt ? 1 - Math.exp(-dt * 5) : 1);
  const port = W / H < .8, base = Math.max(14.6 / (Math.tan(13 * rad) * W / H) + 9, 82), macro = port ? 40 : 31, e = S.z * S.z * (3 - 2 * S.z);
  const dist = Math.exp(Math.log(base) + (Math.log(S.f === 'drop' ? macro * .72 : macro) - Math.log(base)) * e);
  yaw.rotation.y = S.yaw; yaw.updateMatrixWorld(true); tmp.copy(fw).applyMatrix4(yaw.matrixWorld); tgt.copy(foc).lerp(tmp, e);
  if (Q.has('d')) { cam.fov = +(Q.get('fov') || 26); }
  let dist2 = dist; if (DV) { const [X, Y, T, Z] = U.uEye.value.toArray(); const yy = Y + DV.y * U.uPup.value; tmp.set(X, yy, Z - .9 + yy * T).applyMatrix4(tilt.matrixWorld); tgt.lerp(tmp, DV.c); dist2 = Math.exp(Math.log(dist) + (Math.log(3.1) - Math.log(dist)) * DV.k); }
  const dd = Q.has('d') ? +Q.get('d') : dist2; if (Q.has('t')) tgt.set(...Q.get('t').split(',').map(Number));
  cam.position.set(0, Math.sin(S.el), Math.cos(S.el)).multiplyScalar(dd).add(tgt); cam.position.y = Math.max(cam.position.y, U.uGround.value + 1.2); cam.lookAt(tgt); cam.near = Math.max(.4, dd - 40); cam.updateMatrixWorld(true);
  U.uCam.value.copy(cam.position); U.uRingInv.value.copy(tilt.matrixWorld).invert(); U.uRingRot.value.setFromMatrix4(tilt.matrixWorld); U.uDropInv.value.copy(dropG.matrixWorld).invert();
  [ring, eye, back].forEach(o => o.material.uniforms.uModelRot.value.copy(U.uRingRot.value)); drop.material.uniforms.uModelRot.value.setFromMatrix4(dropG.matrixWorld); gem.material.uniforms.uGemRot.value.setFromMatrix4(dropG.matrixWorld);
}
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
let off = 0, offW = 0, was = false, warm = 0, last = performance.now(), fps = [], slow = 0, NMAX = 24; window.KUZEM = { S, stat: { fps: 0 }, U, frames: () => Q.has('shot') && !Q.has('lite') && !KUZEM.rich ? 0 : n, low: () => tmp.set(0, -7.75, 1.4).applyMatrix4(dropG.matrixWorld).project(cam).y * -H / 2 + H / 2, form: setForm, tint: async (a, b, k) => { await need(a); await need(b); U.uIris.value = bank[a]; U.uIris2.value = bank[b]; U.uMix.value = k; }, gl, lv: () => lv, size: () => [A.width, A.height], full: () => [F.width, F.height], LG, shoot: (y, e, z, f, dt, k) => { S.yaw = y; S.el = e; S.z = z; S.f = f; swing(dt); place(dt); n = 0; for (let i = 0; i < k; i++) frame(false); return canvas.toDataURL('image/jpeg', .95); } };
const shift = () => { if (off < .004) return; const e = cam.projectionMatrix.elements; if (W / H < .8) e[9] -= .46 * off; else if (W > 700) e[8] -= Math.min(.34, 380 / W) * off; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
let soft = -1e9, odd = false;
function frame(moving) {
  if ((!DW || DW.t < .25) && !(moving && lv > 2 && hs && (odd = !odd))) shade(); // на загруженном устройстве тень через кадр
  if (moving) { if (n > 6) soft = performance.now(); U.uSteps.value = DV ? 12 : lv > 2 ? 16 : 22; cam.clearViewOffset(); cam.updateProjectionMatrix(); shift(); gl.setRenderTarget(A); if (DW && DW.full) { gl.setClearColor(0, 1); gl.clear(); } else { gl.clear(); gl.render(scene, cam); } const sw = Q.has('film') ? 0 : Math.max(0, 1 - (performance.now() - soft) / 110); outM.uniforms.a.value = A.texture; outM.uniforms.b.value = sw ? B1.texture : A.texture; outM.uniforms.w.value = sw; pass(outM, null); return; }
  U.uSteps.value = 28;
  if (!n) { cam.clearViewOffset(); } else { const w = gl.domElement.width, h = gl.domElement.height; cam.setViewOffset(w, h, halton(n, 2) - .5, halton(n, 3) - .5, w, h); }
  cam.updateProjectionMatrix(); shift(); gl.setRenderTarget(F); gl.clear(); gl.render(scene, cam);
  mixM.uniforms.a.value = F.texture; mixM.uniforms.b.value = B1.texture; mixM.uniforms.k.value = 1 / (n + 1); pass(mixM, B0); [B0, B1] = [B1, B0]; n++; outM.uniforms.a.value = Q.has('shot') ? B1.texture : A.texture; outM.uniforms.b.value = B1.texture; outM.uniforms.w.value = Q.has('shot') ? 1 : clamp((n - 3) / 14, 0, 1); /* чёткость приходит плавно */ pass(outM, null);
}
// ---------- приглашение: кольцо оборачивается к гостю, зрачок раскрывается, внутри появляется вход
const inEl = document.querySelector('#in'), root = document.documentElement; let quiet = 0, open_ = 0;
const eN = new V3, eC = new V3, eR = new V3;
function invite(dt, now) {
  if (!inEl) return false; const busy = drag && !tap || Math.abs(S.vy) > .25 || root.classList.contains('ph') || S.z > .3 || Q.has('shot') && !Q.has('open');
  const dive = root.classList.contains('dive'); quiet = busy ? 0 : quiet + dt;
  if (!dive && quiet > 1.6 && S.tyaw == null && Math.abs(S.yaw - near(-.06)) > .02) { S.tyaw = near(-.06); if (S.el < .24 || S.el > .5) S.tel = .36; }
  eN.set(0, 0, 1).applyMatrix3(U.uRingRot.value); const face = eN.dot(eC.copy(cam.position).normalize());
  const t = dive || (quiet > .4 && face > .86) ? 1 : 0, d = t - open_; if (Math.abs(d) > .002) open_ += d * (1 - Math.exp(-dt * (t ? 3 : 9)));
  if (!DW) U.uDive.value = .9 * open_; const P = DW ? U.uPup.value : (Q.has('piece') ? .74 : 1.18) + 1.04 * open_, ch = Math.abs(P - U.uPup.value) > .002; if (ch) U.uPup.value = P;
  const [X, Y, T, Z] = U.uEye.value.toArray(), p = (o, x, y) => { o.set(X + x, Y + y, Z - .9 + (Y + y) * T).applyMatrix4(tilt.matrixWorld).project(cam); o.x = (o.x * .5 + .5) * W; o.y = (.5 - o.y * .5) * H; return o; };
  p(eC, 0, 0); p(eR, P, 0); const rad_ = Math.hypot(eR.x - eC.x, eR.y - eC.y);
  inEl.style.transform = `translate(${eC.x.toFixed(1)}px,${eC.y.toFixed(1)}px) translate(-50%,-50%)`; inEl.style.setProperty('--r', rad_.toFixed(1) + 'px');
  dot(eC.x, eC.y, Math.hypot(eR.x - eC.x, eR.y - eC.y));
  if (DW && rad_ > Math.hypot(Math.max(eC.x, W - eC.x), Math.max(eC.y, H - eC.y)) * 1.12) DW.full = true; // зрачок закрыл весь экран, дальше рисовать нечего
  inEl.classList.toggle('yes', open_ > .4 && !dive && !busy); return ch; }
// ---------- режим съёмки: поза, зрачок и вход зависят только от времени t, поэтому проход каждый раз одинаковый
const F0 = 3, sm = (a, b, t) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * q * (q * (6 * q - 15) + 10); }; let ft = -1;
const pose = t => { S.yaw = (-62 + 58.5 * sm(-.5, 2.8, t) + (Q.has('film') && !Q.has('intro') ? 1.6 * Math.sin((t - 1.7) * 2.1) * sm(1.5, 2.4, t) : 0)) * rad; S.el = (25 - 4.4 * sm(0, 2.5, t)) * rad; S.z = 0; S.f = 'ring'; U.uPup.value = 1.18 + 1.04 * sm(1, 2.5, t); DV = null; U.uDive.value = .9 * sm(1, 2.4, t);  if (t > F0) diveTo(t - F0, { y: S.yaw, y1: -.03, e: S.el, p: U.uPup.value }); };
KUZEM.film = (t, fine) => {
  if (ft < 0 || t < ft) { pose(0); D.x = D.z = D.vx = D.vz = D.pv = 0; pose(.001); const y1 = S.yaw; pose(0); D.pv = (y1 - S.yaw) / .001; D.x = -clamp(D.pv * D.pv, 0, 40) * .9 / 150; D.py = S.yaw; hs = null; hm = hi = 0; ft = 0; }
  while (ft < t - 1e-6) { const h = Math.min(1 / 120, t - ft); ft += h; pose(ft); swing(h); }
  place(0); { const [X, Y, T, Z] = U.uEye.value.toArray(), pp = (o, x) => { o.set(X + x, Y, Z - .9 + Y * T).applyMatrix4(tilt.matrixWorld).project(cam); o.x = (o.x * .5 + .5) * W; o.y = (.5 - o.y * .5) * H; }; cam.clearViewOffset(); cam.updateProjectionMatrix(); pp(eC, 0); pp(eR, U.uPup.value); dot(eC.x, eC.y, Math.hypot(eR.x - eC.x, eR.y - eC.y)); }
  n = 0; frame(true);
  if (fine) { for (let i = 0; i < fine; i++) frame(false); outM.uniforms.a.value = outM.uniforms.b.value = B1.texture; outM.uniforms.w.value = 1; pass(outM, null); }
  cam.clearViewOffset(); cam.updateProjectionMatrix();
  const [X, Y, T, Z] = U.uEye.value.toArray(), p = (o, x) => { o.set(X + x, Y, Z - .9 + Y * T).applyMatrix4(tilt.matrixWorld).project(cam); o.x = (o.x * .5 + .5) * W; o.y = (.5 - o.y * .5) * H; return o; };
  p(eC, 0); p(eR, U.uPup.value); const r = Math.hypot(eR.x - eC.x, eR.y - eC.y), st = inEl.style, bye = 1 - sm(F0, F0 + .25, t);
  st.transform = `translate(${eC.x.toFixed(2)}px,${eC.y.toFixed(2)}px) translate(-50%,-50%)`; st.setProperty('--r', r.toFixed(2) + 'px'); st.opacity = sm(1.1, 1.7, t) * bye;
  inEl.querySelector('span').style.opacity = sm(1.3, 1.9, t); document.documentElement.style.setProperty('--bye', bye.toFixed(3));
  return [eC.x, eC.y, r]; };
const V = { yaw: 0, el: 0, z: 0 }; const PR = 1.6; let intro = Q.has('yaw') || Q.has('shot') || Q.has('film') || Q.has('still') || calm ? null : 0;
KUZEM.moving = () => intro != null || drag || Math.abs(S.vy) > .05 || S.tyaw != null || !!DW;
KUZEM.dive = () => { if (DW) return; if (form) { setForm(form.to); form = null; } S.vy = S.ve = 0; S.tyaw = S.tel = S.tz = null; DW = { t: 0, y: S.yaw, y1: near(-.03), e: S.el, p: U.uPup.value }; if (!Q.has('lv') && maxD * levels[lv] > 1.05) { lv = Math.max(lv, maxD > 1.4 ? 5 : 2); res(); } };
function loop(now) {
  const raw = now - last; last = now; const dt = Math.min(raw / 1000, .05) || .016; let mv = dirty; dirty = false;
  if (!drag) { const f = Math.exp(-dt * 2.9); S.vy *= f; S.ve *= Math.exp(-dt * 4); if (Math.abs(S.vy) > .004 || Math.abs(S.ve) > .004) { S.yaw += S.vy * dt; S.el = clamp(S.el + S.ve * dt, 3 * rad, 84 * rad); mv = true; } else S.vy = S.ve = 0; }
  const k = 1 - Math.exp(-dt * 4.2), go = (key, t) => { if (S[t] == null) { V[key] = 0; return; } const d = S[t] - S[key], w = 5.2; if (Math.abs(d) < 4e-4 && Math.abs(V[key]) < 4e-3) { S[key] = S[t]; S[t] = null; V[key] = 0; } else { const s = Math.ceil(dt / .008), h = dt / s; for (let i = 0; i < s; i++) { V[key] += ((S[t] - S[key]) * w * w - 2 * w * V[key]) * h; S[key] += V[key] * h; } } mv = true; };
  if (intro != null && (drag || S.vy || S.ve || S.tyaw != null || S.tz != null || DW)) intro = null;
  if (intro != null) { intro += Math.min(dt, 1 / 40) * PR; pose(Math.min(intro, 2.95)); open_ = (U.uPup.value - 1.18) / 1.04; mv = true; if (intro >= 2.95) intro = null; }
  if (DW) { DW.t += Math.min(raw / 1000, 1 / 30); diveTo(DW.t, DW); mv = true; if (!DW.o && DW.t >= OPEN) { DW.o = true; parent.postMessage('kuzem:open', '*'); } if (DW.t > 3.2) return; }
  go('yaw', 'tyaw'); go('el', 'tel'); go('z', 'tz');
  if (S.f === 'ring' && S.z > .08 && S.tz == null) S.f = 'eye'; 
  if (form) { form.t = Math.min(1, form.t + dt / .95); const q = form.t, e = q * q * q * (q * (6 * q - 15) + 10); setForm(form.from + (form.to - form.from) * e); mv = true; if (q >= 1) form = null; }
  if (fade != null) { fade = Math.min(1, fade + dt / .55); U.uMix.value = fade * fade * (3 - 2 * fade); mv = true; if (fade >= 1) { U.uIris.value = U.uIris2.value; U.uMix.value = 0; fade = null; } }
  off += ((document.documentElement.classList.contains('ph') ? 1 : 0) - off) * k; if (Math.abs(off - offW) > .002) { offW = off; mv = true; }
  if (swing(dt)) mv = true; if (fw.distanceToSquared(S.f === 'drop' ? dropP : eyeP) > 1e-5) mv = true;
  if (invite(dt, now)) mv = true;
  if (Q.has('spin')) { S.yaw += dt * +Q.get('spin'); mv = true; }
  if (mv) { place(dt); n = 0; frame(true); } else if (n < NMAX) frame(false); // дальше кадр готов, видеокарта отдыхает
  // подбираем чёткость под устройство, только пока кольцо в движении
  if (mv && was && raw < 250 && warm++ > 8) { fps.push(raw); if (fps.length > 14) { const m = fps.reduce((a, b) => a + b) / fps.length; KUZEM.stat.fps = 1000 / m; fps = []; if (!Q.has('lv')) { slow = m > 18.4 ? slow + 1 : 0; if (slow > 0 && lv < levels.length - 1) { slow = 0; warm = 4; lv++; res(); } } } }
  was = mv; requestAnimationFrame(loop);
}
size(); if (intro != null) pose(0); place(0); D.py = S.yaw; // материалы готовим в фоне и сразу под те холсты, в которые рисуем: иначе видеокарта собирает их второй раз и всё замирает
performance.mark('kuzem-c0'); gl.setRenderTarget(F); await gl.compileAsync(scene, cam); performance.mark('kuzem-c1');
quad.material = mixM; gl.setRenderTarget(B0); await gl.compileAsync(qs, quadCam); quad.material = glowM; gl.setRenderTarget(G); await gl.compileAsync(qs, quadCam); quad.material = outM; gl.setRenderTarget(null); await gl.compileAsync(qs, quadCam); performance.mark('kuzem-c2');
// подробная сетка и карта серебра. Пока они едут, гость видит заранее снятое вращение (#p)
const rich = async () => { const [f, sl] = await Promise.all([load('assets/full.kz'), tex('assets/silver.webp', rep)]); gl.initTexture(sl); ring.geometry.dispose(); drop.geometry.dispose(); ring.geometry = f.geo.ring; drop.geometry = f.geo.drop; U.uTex.value.dispose(); U.uTex.value = sl; dirty = true; performance.mark('kuzem-full'); KUZEM.rich = true; };
const pv = document.querySelector('#p'), rolling = intro != null && pv && !pv.paused && !pv.error; if (rolling) pv.playbackRate = PR; frame(true); performance.mark('kuzem-c3'); await new Promise(requestAnimationFrame); frame(false); n = 0; performance.mark('kuzem-c4');
const more = Q.has('lite') ? Promise.resolve() : rich().catch(() => {});
if (rolling) {
  // передача: 3D готово, поза та же, что в кадре ролика
  await Promise.race([more, new Promise(r => setTimeout(r, 6000))]); frame(true);
  // ролик доигрывает поворот до конца, живое 3D подхватывает уже стоящее кольцо. Взялись за кольцо раньше, отдаём сразу
  let grab = false; canvas.addEventListener('pointerdown', () => { grab = true; }, { once: true });
  while (!grab && !pv.ended && !pv.paused && pv.currentTime < 2.9) await new Promise(requestAnimationFrame);
  intro = Math.min(pv.currentTime, 2.94); pose(intro); swing(1 / 60); D.vx = D.vz = D.pv = 0; D.py = S.yaw; open_ = (U.uPup.value - 1.18) / 1.04; quiet = 2; place(0); n = 0; frame(true);
}
document.documentElement.classList.add('on'); performance.mark('kuzem-live'); last = performance.now(); if (!Q.has('film')) requestAnimationFrame(loop);
if (rolling) setTimeout(() => { pv.pause(); pv.style.display = 'none'; }, 900);
if (Q.has('c')) { const k = COLORS[+Q.get('c')]; await need(k); color(k, true); }
// остальные радужки грузим, когда кольцо в покое
(function calmly() { if (Q.has('lite') || DW) return; if (KUZEM.moving() && !Q.has('film')) return setTimeout(calmly, 250); more.then(async () => { for (const k of COLORS) await need(k); }).catch(() => {}); })();
