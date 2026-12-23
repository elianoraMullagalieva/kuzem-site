// Сжатая сетка кольца: разности соседних значений, байты по плоскостям, gzip. Распаковка силами браузера.
import { BufferGeometry, BufferAttribute } from 'three';
// на слабой связи запрос может оборваться: пробуем ещё несколько раз
export async function again(f, n = 4) { for (let i = 0; ; i++) try { return await f(i); } catch (e) { if (i >= n) throw e; await new Promise(r => setTimeout(r, 500 * 2 ** i)); } }
const blob = url => again(i => !i && window.KZ?.[url] || fetch(url).then(r => { if (!r.ok) throw Error(url + ' ' + r.status); return r.blob(); }));
export async function unzip(url) {
  const b = await blob(url), h = new Uint8Array(await b.slice(0, 2).arrayBuffer());
  if (h[0] !== 31 || h[1] !== 139) return b.arrayBuffer(); // хостинг уже распаковал сам
  return new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export async function load(url) {
  const buf = await unzip(url), n0 = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n0)));
  const B = new Uint8Array(buf, 4 + n0); let o = 0; const geo = {};
  const read = (n, k, out, st, of) => { let v = 0; for (let i = 0; i < n; i++) { let z = B[o + i]; if (k > 1) z |= B[o + n + i] << 8; if (k > 2) z |= B[o + 2 * n + i] << 16; v += (z >>> 1) ^ -(z & 1); out[i * st + of] = v; } o += n * k; };
  for (const [name, [n, m, lo, hi]] of Object.entries(head.mesh)) {
    const p = new Float32Array(n * 3), oct = new Int32Array(n * 2), nr = new Int16Array(n * 4), bk = new Uint8Array(n * 4), ix = n < 65536 ? new Uint16Array(m) : new Uint32Array(m);
    for (let k = 0; k < 3; k++) read(n, 3, p, 3, k); for (let k = 0; k < 2; k++) read(n, 2, oct, 2, k);
    for (let k = 0; k < 3; k++) { let v = 0; for (let i = 0; i < n; i++) { v = (v + B[o + i]) & 255; bk[i * 4 + k] = v; } o += n; } read(m, 3, ix, 1, 0);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) p[i * 3 + k] = lo[k] + p[i * 3 + k] / head.kp * (hi[k] - lo[k]); bk[i * 4 + 3] = 255;
      let x = oct[i * 2] / head.kn * 2 - 1, y = oct[i * 2 + 1] / head.kn * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (a >= 0 ? 1 : -1); y = (1 - Math.abs(a)) * (y >= 0 ? 1 : -1); }
      const l = 32767 / Math.hypot(x, y, z); nr[i * 4] = x * l; nr[i * 4 + 1] = y * l; nr[i * 4 + 2] = z * l;
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(nr, 4, true)); g.setAttribute('_bake', new BufferAttribute(bk, 4, true)); g.setIndex(new BufferAttribute(ix, 1)); geo[name] = g;
  }
  return { geo, head };
}
