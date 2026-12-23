// Your own iris photo. Всё считается прямо на устройстве: снимок никуда не отправляется и не сохраняется.
const PR = .292, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const CSS = `#ph{position:fixed;z-index:4;left:28px;top:50%;transform:translateY(-50%);width:344px;padding:22px 24px 24px;background:#f1eadb;color:#5b1626;border-radius:20px;font-size:17px;line-height:1.35;animation:phi .5s cubic-bezier(.2,.7,.1,1) both}
@keyframes phi{from{opacity:0;translate:0 24px}}#ph h2{font-size:23px;font-weight:400;margin-bottom:14px}#ph .x{position:absolute;right:10px;top:10px;width:44px;height:44px;font-size:26px;line-height:1}
#ph .w{position:relative;width:240px;height:240px;margin:0 auto 14px;border-radius:50%;overflow:hidden;background:#e2d8c4;touch-action:none;cursor:grab}#ph .w canvas{width:100%;height:100%;display:block}#ph .w.g{cursor:grabbing}
#ph .pick{position:absolute;inset:0;width:100%;height:100%;display:grid;place-content:center;text-align:center;padding:40px;font-size:18px}#ph .pick[hidden]{display:none}
#ph label{display:grid;grid-template-columns:74px 1fr;align-items:center;min-height:44px}#ph input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:44px;background:none;margin:0;cursor:pointer}
#ph input::-webkit-slider-runnable-track{height:1px;background:#5b1626}#ph input::-moz-range-track{height:1px;background:#5b1626}#ph input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-11px;border-radius:50%;background:#5b1626}#ph input::-moz-range-thumb{width:22px;height:22px;border:0;border-radius:50%;background:#5b1626}
#ph .n{font-size:15px;margin:6px 0 14px;opacity:.86}#ph .r{display:flex;gap:8px}#ph .r button{flex:1;min-height:48px;border-radius:24px;border:1px solid #5b1626}#ph .r .ok{background:#5b1626;color:#f1eadb}#ph :focus-visible{outline-color:#5b1626}#ph.e .a{opacity:.35;pointer-events:none}
@media(max-width:719px){#ph{left:0;right:0;bottom:0;top:auto;transform:none;width:auto;border-radius:22px 22px 0 0;padding:16px 20px calc(16px + env(safe-area-inset-bottom,0px))}#ph h2{font-size:20px;margin-bottom:8px}#ph .g2{display:grid;grid-template-columns:148px 1fr;gap:14px;align-items:center}#ph .w{width:148px;height:148px;margin:0}#ph .pick{padding:16px;font-size:16px}#ph label{grid-template-columns:1fr;min-height:0}#ph label span{margin-bottom:-10px}#ph .n{font-size:14px;margin:8px 0 10px}}
@media(max-height:560px) and (min-width:720px){#ph{padding:12px 20px;border-radius:14px}#ph h2,#ph .n{display:none}#ph .w{width:130px;height:130px;margin-bottom:0}}`;
let el = null, api = null, img = null, data = null, V = { x: 0, y: 0, r: 100, p: .32 }, view, vg, out, busy = 0, full = 0, orig = 1, first = true;
export function open(a) {
  api = a; first = true;
  if (!el) build();
  el.hidden = false; document.body.append(el); if (img) { draw(); paint(true); } el.querySelector(img ? '.ok' : '.pick').focus({ preventScroll: true });
}
function build() {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  el = Object.assign(document.createElement('section'), { id: 'ph', className: 'e' }); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Your own iris photo');
  el.innerHTML = `<h2>Your eye in the ring</h2><button class="x" aria-label="Close">×</button><div class="g2"><div class="w"><canvas width="480" height="480"></canvas><button class="pick">Choose an eye photo</button></div><div class="a"><label><span>Size</span><input type="range" class="s" min="0" max="1" step=".002"></label><label><span>Pupil</span><input type="range" class="z" min=".12" max=".62" step=".002"></label></div></div><p class="n">Move the photo so the iris fits the circle. It stays on your device and is never sent.</p><div class="r"><button class="new a">Another photo</button><button class="ok a">Done</button></div><input type="file" accept="image/*" hidden>`;
  const $ = q => el.querySelector(q), file = $('[type=file]'), w = $('.w'); view = $('canvas'); vg = view.getContext('2d'); out = document.createElement('canvas');
  $('.pick').onclick = $('.new').onclick = () => { file.value = ''; file.click(); };
  const close = () => { el.hidden = true; el.remove(); api.close(); }; $('.x').onclick = $('.ok').onclick = close; el.addEventListener('keydown', e => { if (e.key === 'Escape') close(); e.stopPropagation(); });
  file.onchange = () => file.files[0] && take(file.files[0]);
  $('.s').oninput = e => { V.r = rng(+e.target.value); draw(); paint(); }; $('.z').oninput = e => { V.p = +e.target.value; draw(); paint(); };
  const pts = new Map; let pd = 0;
  w.addEventListener('pointerdown', e => { if (!img) return; w.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; w.classList.add('g'); });
  w.addEventListener('pointermove', e => { const q = pts.get(e.pointerId); if (!q) return; const k = V.r / (w.clientWidth * .5 * RIM); if (pts.size === 1) { V.x -= (e.clientX - q[0]) * k; V.y -= (e.clientY - q[1]) * k; } pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) V.r = clamp(V.r * pd / d, rng(0), rng(1)); pd = d; } V.x = clamp(V.x, 0, img.width); V.y = clamp(V.y, 0, img.height); draw(); paint(); });
  const up = e => { pts.delete(e.pointerId); pd = 0; if (!pts.size) w.classList.remove('g'); }; w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  w.addEventListener('wheel', e => { if (!img) return; e.preventDefault(); V.r = clamp(V.r * Math.exp(e.deltaY * .0012), rng(0), rng(1)); draw(); paint(); }, { passive: false });
}
const RIM = .86, big = () => Math.max(img.width, img.height), rng = t => big() * .04 * Math.pow(16, 1 - t); // вправо крупнее
async function take(f) {
  const n = el.querySelector('.n'), u = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)); img = document.createElement('canvas'); orig = i.naturalWidth; img.width = Math.round(i.naturalWidth * k); img.height = Math.round(i.naturalHeight * k);
    const g = img.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, img.width, img.height); data = g.getImageData(0, 0, img.width, img.height);
  } catch { n.textContent = 'The browser could not open this photo. Try JPG or PNG.'; return; } finally { URL.revokeObjectURL(u); }
  V = find(); V.k0 = orig / img.width; n.textContent = V.r * V.k0 < 70 ? 'The eye is too small here. Take it closer, by a window.' : 'Move the photo so the iris fits the circle. It stays on your device and is never sent.';
  el.classList.remove('e'); el.querySelector('.pick').hidden = true; draw(); paint(true);
}
// ищем зрачок и край радужки: самый резкий переход яркости по кругу
function find() {
  const k = 200 / big(), w = Math.round(img.width * k), h = Math.round(img.height * k), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.filter = 'blur(1px)'; g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data;
  const L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = d[i * 4] * .5 + d[i * 4 + 1] * .4 + d[i * 4 + 2] * .1;
  const at = (x, y) => L[clamp(Math.round(y), 0, h - 1) * w + clamp(Math.round(x), 0, w - 1)], P = [], R = [];
  for (let i = 0; i < 20; i++) P.push([Math.cos(i * Math.PI / 10), Math.sin(i * Math.PI / 10)]); for (let i = -4; i <= 4; i++) for (const s of [0, Math.PI]) R.push([Math.cos(s + i * .13 + .08), Math.sin(s + (s ? -1 : 1) * i * .13 + .08)]);
  const ring = (x, y, r, S) => { let s = 0; for (const [a, b] of S) s += at(x + a * r, y + b * r); return s / S.length; };
  let best = -1, bx = w / 2, by = h / 2, bp = Math.min(w, h) * .12; const m = Math.min(w, h);
  const test = (x, y, r) => { const i = ring(x, y, r * .55, P), a = ring(x, y, r * .86, P), b = ring(x, y, r * 1.16 + .5, P), v = (b - a) * Math.max(0, 1 - i / 130) * Math.max(0, 1 - Math.abs(a - i) / 60) * Math.pow(r / m, .35); if (v > best) { best = v; bx = x; by = y; bp = r; } };
  for (let y = h * .12; y < h * .88; y += 3) for (let x = w * .12; x < w * .88; x += 3) { if (at(x, y) > 95) continue; for (let r = 3; r < m * .3; r *= 1.16) test(x, y, r); }
  const cx = bx, cy = by, cr = bp; for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) for (let r = cr * .8; r < cr * 1.25; r += .4) test(x, y, r);
  // если сразу за найденным кругом светлый белок, это уже край радужки, а зрачок внутри
  let sc = 0; for (const [a, b] of R) { const o = (clamp(Math.round(by + b * bp * 1.3), 0, h - 1) * w + clamp(Math.round(bx + a * bp * 1.3), 0, w - 1)) * 4, mx = Math.max(d[o], d[o + 1], d[o + 2]), mn = Math.min(d[o], d[o + 1], d[o + 2]); if (mx > 105 && (mx - mn) / mx < .30) sc++; }
  if (best >= 4 && sc >= R.length * .34) { let v0 = -1, q = .36; for (let r = bp * .22; r < bp * .6; r += .25) { const v = ring(bx, by, r * 1.12 + .4, P) - ring(bx, by, r * .85, P); if (v > v0) { v0 = v; q = r / bp; } } return { x: bx / k, y: by / k, r: bp * 1.02 / k, p: v0 > 3 ? q : .36 }; }
  let br = bp * 2.6, bi = -1, ix = bx; for (let o = -.16; o <= .16; o += .04) for (let r = bp * 1.55; r < Math.min(bp * 6.5, m * .75); r += .5) { const x = bx + o * bp; const v = ring(x, by, r * 1.07 + .5, R) - ring(x, by, r * .93, R); if (v > bi) { bi = v; br = r; ix = x; } }
  if (best < 4) return { x: img.width / 2, y: img.height / 2, r: m / k * .3, p: .34 };
  return { x: (bx * .4 + ix * .6) / k, y: by / k, r: br / k, p: clamp(bp / br, .12, .62) };
}
function draw() {
  const n = view.width, R = n / 2 * RIM, k = R / V.r; vg.fillStyle = '#e2d8c4'; vg.fillRect(0, 0, n, n); vg.imageSmoothingQuality = 'high'; vg.drawImage(img, n / 2 - V.x * k, n / 2 - V.y * k, img.width * k, img.height * k);
  vg.fillStyle = 'rgba(241,234,219,.62)'; vg.beginPath(); vg.rect(0, 0, n, n); vg.arc(n / 2, n / 2, R, 0, TAU); vg.fill('evenodd'); vg.lineWidth = 3; vg.strokeStyle = '#f1eadb'; vg.beginPath(); vg.arc(n / 2, n / 2, R, 0, TAU); vg.stroke(); vg.setLineDash([9, 9]); vg.beginPath(); vg.arc(n / 2, n / 2, R * V.p, 0, TAU); vg.stroke(); vg.setLineDash([]);
  el.querySelector('.s').value = 1 - Math.log(V.r / (big() * .04)) / Math.log(16); el.querySelector('.z').value = V.p;
}
function paint(now) {
  cancelAnimationFrame(busy); clearTimeout(full);
  const go = n => { iris(n); api.paint(out, first); first = false; };
  if (now) go(512); else busy = requestAnimationFrame(() => go(384)); full = setTimeout(() => { go(1024); const t = document.createElement('canvas'); t.width = t.height = 88; const s = out.width, m = s / 1.04; t.getContext('2d').drawImage(out, (s - m) / 2, (s - m) / 2, m, m, 0, 0, 88, 88); api.thumb(t.toDataURL('image/webp', .85)); }, 320);
}
// снимок -> ровная развёртка по кругу -> радужка для кольца
function iris(N) {
  const A = N > 600 ? 1440 : 720, H = N > 600 ? 224 : 112, { data: s, width: w, height: h } = data, pol = new Float32Array(A * H * 3), ok = new Float32Array(A * H), lum = (i) => pol[i * 3] * .35 + pol[i * 3 + 1] * .5 + pol[i * 3 + 2] * .15;
  for (let j = 0; j < H; j++) { const r = V.r * (V.p + .012 + (1 - V.p - .03) * j / (H - 1)); for (let a = 0; a < A; a++) { const t = a / A * 6.283185, x = V.x + Math.cos(t) * r - .5, y = V.y + Math.sin(t) * r - .5, i = j * A + a; if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) continue; ok[i] = 1; const X = x | 0, Y = y | 0, u = x - X, v = y - Y, o = (Y * w + X) * 4; for (let k = 0; k < 3; k++) pol[i * 3 + k] = (s[o + k] * (1 - u) + s[o + 4 + k] * u) * (1 - v) + (s[o + w * 4 + k] * (1 - u) + s[o + w * 4 + 4 + k] * u) * v; } }
  // медиана по каждому кругу; блики, ресницы и веко выбиваются из неё
  const med = new Float32Array(H * 3), ml = new Float32Array(H); for (let j = 0; j < H; j++) { const L = []; for (let a = 0; a < A; a += 8) { const i = j * A + a; if (ok[i]) L.push([lum(i), i]); } L.sort((p, q) => p[0] - q[0]); if (!L.length) { for (let k = 0; k < 3; k++) med[j * 3 + k] = j ? med[(j - 1) * 3 + k] : 90; ml[j] = j ? ml[j - 1] : 90; continue; } const lo = L.length * .3 | 0, hi = Math.max(lo + 1, L.length * .7 | 0); for (let q = lo; q < hi; q++) for (let k = 0; k < 3; k++) med[j * 3 + k] += pol[L[q][1] * 3 + k] / (hi - lo); ml[j] = L[L.length >> 1][0]; }
  const step = A / 72, bh = Math.ceil(H / 14), gw = 72, gh = 14, gd = new Float32Array(gw * gh); // крупные клетки: где снимок годен
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let c = 0, g = 0, sk = 0; for (let j = y * bh; j < Math.min(H, (y + 1) * bh); j += 2) for (let a = x * step; a < (x + 1) * step; a += 2) { const i = j * A + a; c++; if (!ok[i]) continue; const l = lum(i), m = ml[j]; let dc = 0; for (let k = 0; k < 3; k++) dc += Math.abs(pol[i * 3 + k] / (l + 8) - med[j * 3 + k] / (m + 8)); sk += dc; if (l < m * 1.75 + 14 && l > m * .32 - 4) g++; } gd[y * gw + x] = c && g / c > .82 && sk / c < .42 ? 1 : 0; }
  const G = (x, y) => gd[clamp(y, 0, gh - 1) * gw + (x + gw * 4) % gw], soft = new Float32Array(gw * gh); for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let m = 0, q = 1; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { m += G(x + a, y + b) / 9; q = Math.min(q, G(x + a, y + b)); } soft[y * gw + x] = G(x, y) * (.25 * m + .75 * q); }
  const W = (a, j) => { const x = a / step - .5, y = clamp(j / bh - .5, 0, gh - 1.001), X = Math.floor(x), Y = y | 0, u = x - X, v = y - Y, g = (p, q) => soft[Math.min(q, gh - 1) * gw + (p + gw) % gw]; return (g(X, Y) * (1 - u) + g(X + 1, Y) * u) * (1 - v) + (g(X, Y + 1) * (1 - u) + g(X + 1, Y + 1) * u) * v; };
  const wt = new Float32Array(A * H); for (let j = 0; j < H; j++) for (let a = 0; a < A; a++) wt[j * A + a] = W(a, j) * ok[j * A + a];
  const sh = [0, .5, .31, .69, .13, .87, .42, .77, .22, .06, .94].map(q => Math.round(q * A)), res = new Float32Array(A * H * 3); // испорченное закрываем чистыми секторами того же круга
  for (let j = 0; j < H; j++) for (let a = 0; a < A; a++) { let sum = 0, r = 0, g = 0, b = 0; for (const q of sh) { const i = j * A + (a + q) % A, z = (1 - sum) * wt[i]; if (z > 0) { r += pol[i * 3] * z; g += pol[i * 3 + 1] * z; b += pol[i * 3 + 2] * z; sum += z; } if (sum > .985) break; } const z = 1 - sum, i = (j * A + a) * 3; res[i] = r + med[j * 3] * z; res[i + 1] = g + med[j * 3 + 1] * z; res[i + 2] = b + med[j * 3 + 2] * z; }
  // убираем свет и тень снимка: их даст сама студия вокруг кольца
  const bl = new Float32Array(72), all = []; for (let x = 0; x < 72; x++) { let c = 0, m = 0; for (let j = H * .15 | 0; j < H * .85; j += 3) for (let a = x * step; a < (x + 1) * step; a += 4) { const i = (j * A + a) * 3; const l = res[i] * .35 + res[i + 1] * .5 + res[i + 2] * .15; m += l; c++; all.push(l); } bl[x] = m / c; }
  for (let q = 0; q < 6; q++) { const c = bl.slice(); for (let x = 0; x < 72; x++) bl[x] = (c[(x + 71) % 72] + c[x] * 2 + c[(x + 1) % 72]) / 4; } const mean = bl.reduce((p, q) => p + q) / 72; all.sort((p, q) => p - q); const top = all[all.length * .97 | 0] || 200, gain = clamp(196 / (top + 4), .7, 3.4);
  out.width = out.height = N; const g = out.getContext('2d'), im = g.createImageData(N, N), D = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = ((x + .5) / N * 2 - 1) * 1.04, v = ((y + .5) / N * 2 - 1) * 1.04, r = Math.hypot(u, v), o = (y * N + x) * 4; D[o + 3] = 255; const q = (r - PR) / (1 - PR); if (q < -.03) continue; let t = Math.atan2(v, u) / 6.283185; if (t < 0) t++; const a = t * A, jj = clamp(q, 0, 1) * (H - 1.001), X = a | 0, Y = jj | 0, fu = a - X, fv = jj - Y, i0 = (Y * A + X % A) * 3, i1 = (Y * A + (X + 1) % A) * 3, n = A * 3;
    const bx = a / step - .5, B = Math.floor(bx), fb = bx - B, ev = Math.pow(mean / ((bl[(B + 72) % 72] * (1 - fb) + bl[(B + 1) % 72] * fb) + 3), .8) * gain; let pm = clamp((q + .012 + .004 * Math.sin(t * 31)) / .06, 0, 1); pm *= pm * (3 - 2 * pm); const li = clamp((q - .84) / .16, 0, 1), e = ev * pm * (1 - .5 * Math.pow(li, 1.6)) * (r > 1 ? .8 : 1);
    const c = [0, 1, 2].map(k => ((res[i0 + k] * (1 - fu) + res[i1 + k] * fu) * (1 - fv) + (res[i0 + n + k] * (1 - fu) + res[i1 + n + k] * fu) * fv) * e), l = c[0] * .35 + c[1] * .5 + c[2] * .15; for (let k = 0; k < 3; k++) D[o + k] = l + (c[k] - l) * 1.02; }
  g.putImageData(im, 0, 0);
}
