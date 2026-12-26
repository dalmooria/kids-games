'use strict';
// ───────── 복셀 빌더와 3D 모델 ─────────
const V3 = THREE.Vector3;
const _c = new THREE.Color();
function hash3(x, y, z) { let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); }

// 16px 픽셀 노이즈 텍스처: 모든 블록 면에 곱해서 마인크래프트 같은 질감을 준다
const pixelTex = (() => {
  const s = 32, d = new Uint8Array(s * s * 4);
  for (let i = 0; i < s * s; i++) { const v = 226 + Math.floor(hash3(i % s, Math.floor(i / s), 3) * 5) * 7; d.set([v, v, v, 255], i * 4); }
  const t = new THREE.DataTexture(d, s, s); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();

const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
];

class Geo { // 정점 색이 있는 큐브 배치기
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.L = []; }
  quad(vs, n, cols, uw = 1, uh = 1, ou = 0, ov = 0, lay = 0) {
    const b = this.p.length / 3;
    for (let k = 0; k < 4; k++) { this.p.push(...vs[k]); this.n.push(...n); this.c.push(cols[k].r, cols[k].g, cols[k].b); }
    this.u.push(ou, ov, ou + uw, ov, ou + uw, ov + uh, ou, ov + uh);
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); this.L.push(lay, lay, lay, lay);
  }
  merge(t, x, y, z, ry = 0, s = 1, tint) { // 템플릿을 회전·확대해 복사
    const b = this.p.length / 3, c = Math.cos(ry), q = Math.sin(ry), k = tint ? new THREE.Color(tint) : null, n = t.p.length;
    for (let i = 0; i < n; i += 3) { const a = t.p[i] * s, d = t.p[i + 2] * s; this.p.push(x + a * c + d * q, y + t.p[i + 1] * s, z - a * q + d * c); const e = t.n[i], f = t.n[i + 2]; this.n.push(e * c + f * q, t.n[i + 1], -e * q + f * c); if (k) this.c.push(t.c[i] * k.r, t.c[i + 1] * k.g, t.c[i + 2] * k.b); else this.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); }
    for (const v of t.u) this.u.push(v); for (const v of t.L) this.L.push(v); for (const v of t.i) this.i.push(v + b);
  }
  // 중심 x,z 와 바닥 y 기준 상자. shade: 아래쪽을 어둡게 하는 정도
  box(x, y, z, sx, sy, sz, color, o = {}) {
    const col = new THREE.Color(color); const j = 1 + (hash3(x * 1.3, y * 2.1, z * 1.7) - 0.5) * (o.jit ?? 0.1);
    col.multiplyScalar(j); const dark = col.clone().multiplyScalar(1 - (o.shade ?? 0.14));
    const ca = Math.cos(o.ry || 0), sa = Math.sin(o.ry || 0);
    const lay = o.m ?? (this.auto ? matOf(color) : 0), ou = Math.floor(hash3(x, y, z) * 32) / 32, ov = Math.floor(hash3(z, x, y) * 32) / 32;
    for (const [n, vs] of FACES) {
      if (o.nobottom && n[1] < 0) continue;
      const q = vs.map(v => { const lx = (v[0] - 0.5) * sx, lz = (v[2] - 0.5) * sz; return [x + lx * ca + lz * sa, y + v[1] * sy, z - lx * sa + lz * ca]; });
      const nn = [n[0] * ca + n[2] * sa, n[1], -n[0] * sa + n[2] * ca];
      const w = n[0] ? sz : sx, h = n[1] ? sz : sy;
      this.quad(q, nn, vs.map(v => v[1] ? col : dark), w / 2, h / 2, ou, ov, lay);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('lay', new THREE.Float32BufferAttribute(this.L, 1)); g.setIndex(this.i); return g;
  }
}
const blockMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: pixelTex });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
function geoMesh(geo, mat = blockMat, shadow = true) { const m = new THREE.Mesh(geo.build(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }

class Vox { // 정수 격자 복셀 + 자유 상자 + 발광 상자
  constructor() { this.m = new Map(); this.extra = []; this.glow = []; }
  k(x, y, z) { return x + ',' + y + ',' + z; }
  set(x, y, z, c) { this.m.set(this.k(x, y, z), [x, y, z, c]); return this; }
  has(x, y, z) { return this.m.has(this.k(x, y, z)); }
  add(x, y, z, sx, sy, sz, c, ry) { this.extra.push([x, y, z, sx, sy, sz, c, ry]); return this; }
  lit(x, y, z, sx, sy, sz, c) { this.glow.push([x, y, z, sx, sy, sz, c]); return this; }
  bounds() {
    const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; const ex = (lo, hi) => { for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], lo[i]); b[i] = Math.max(b[i], hi[i]); } };
    for (const [x, y, z] of this.m.values()) ex([x - .5, y, z - .5], [x + .5, y + 1, z + .5]);
    for (const [x, y, z, sx, sy, sz] of [...this.extra, ...this.glow]) ex([x - sx / 2, y, z - sz / 2], [x + sx / 2, y + sy, z + sz / 2]);
    return [a, b];
  }
  // 가장 긴 축을 1로 정규화한 그룹
  build(swimmer = false) {
    const g = new Geo();
    for (const [x, y, z, c] of this.m.values()) {
      const col = new THREE.Color(c).multiplyScalar(1 + (hash3(x, y, z) - 0.5) * 0.12);
      for (const [n, vs] of FACES) {
        if (this.has(x + n[0], y + n[1], z + n[2])) continue;
        const s = n[1] < 0 ? .8 : 1, cc = col.clone().multiplyScalar(s);
        g.quad(vs.map(v => [x + v[0] - .5, y + v[1], z + v[2] - .5]), n, [cc, cc, cc, cc], .25, .25, hash3(x, z, y), hash3(y, x, z));
      }
    }
    for (const [x, y, z, sx, sy, sz, c, ry] of this.extra) g.box(x, y, z, sx, sy, sz, c, { ry, jit: .06 });
    const [a, b] = this.bounds(), size = Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2]), s = 1 / size;
    const group = new THREE.Group(), u = { t: { value: 0 }, amp: { value: swimmer ? 1 : 0 }, len: { value: 1 } };
    const mk = (geo, mat) => {
      geo.translate(-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, -(a[2] + b[2]) / 2); geo.scale(s, s, s);
      if (swimmer) {
        mat = mat.clone(); mat.customProgramCacheKey = () => 'swim';
        mat.onBeforeCompile = sh => {
          sh.uniforms.uT = u.t; sh.uniforms.uAmp = u.amp;
          sh.vertexShader = 'uniform float uT;uniform float uAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n float k=.5-transformed.z; transformed.x+=sin(uT-k*4.2)*k*k*.16*uAmp;');
        };
      }
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m;
    };
    group.add(mk(g.build(), blockMat));
    if (this.glow.length) { const gg = new Geo(); for (const [x, y, z, sx, sy, sz, c] of this.glow) gg.box(x, y, z, sx, sy, sz, c, { jit: 0, shade: 0 }); const m = mk(gg.build(), glowMat); m.castShadow = false; group.add(m); }
    group.userData = { swim: u, dims: [(b[0] - a[0]) * s, (b[1] - a[1]) * s, (b[2] - a[2]) * s] };
    return group;
  }
}

// ───────── 물고기 ─────────
const PROF = {
  oval: t => Math.pow(Math.sin(Math.PI * Math.min(1, .1 + t * .86)), .62), torp: t => Math.min(1, .34 + 1.25 * Math.pow(t, .75)) * (t > .72 ? 1 - (t - .72) * 1.6 : 1),
  slim: t => (.5 + .5 * Math.sin(Math.PI * Math.min(1, .15 + t * .8))), disc: t => Math.pow(Math.sin(Math.PI * Math.min(1, .06 + t * .9)), .8),
  cat: t => .3 + .7 * Math.pow(t, .7) * (t > .88 ? .8 : 1), long: t => Math.min(1, .45 + t * 1.1) * (t > .8 ? 1 - (t - .8) * 2.2 : 1),
  eel: t => Math.min(1, .35 + t * 1.3) * (t > .93 ? .75 : 1), ribbon: t => Math.min(1, .2 + t * 1.2) * (t > .93 ? .7 : 1),
  puffer: t => Math.pow(Math.sin(Math.PI * Math.min(1, .1 + t * .78)), .55), shark: t => Math.min(1, .25 + 1.35 * Math.pow(t, .85)) * (t > .66 ? 1 - (t - .66) * 1.7 : 1),
  whale: t => Math.min(1, .2 + 1.4 * t) * (t > .9 ? .85 : 1), dragon: t => .55 + .3 * Math.sin(t * 9) * .4 + (t > .78 ? .45 : .1),
};
PROF.dolphin = PROF.shark;
function pattern(p, c, x, y, z, v, t, n, h) { // 몸통 복셀 색 결정
  let col = v > .68 ? c[0] : v < .3 ? c[2] : c[1]; const r = hash3(x * 3 + 1, y * 5, z * 7), A = c[4];
  switch (p) {
    case 'net': if ((y + z) % 2 === 0 && v > .3) return v > .68 ? c[0] : _mix(c[1], A, .55); break;
    case 'bigscale': if ((y * 2 + z) % 4 === 0 && v > .25) return A; break;
    case 'bands': if (z % 4 === 1 && v > .3) return A; break;
    case 'stripeV': if (z % 3 === 0 && v > .22) return A; break;
    case 'stripeH': if (Math.abs(v - .55) < .56 / Math.max(h, 2)) return A; break;
    case 'stripeH2': if (y % 2 === 0 && v > .15) return A; break;
    case 'triline': return v > .66 ? c[0] : v > .33 ? A : c[1];
    case 'leopard': if (r < .3 && v > .28) return A; break;
    case 'spots': if (r < .2 && v > .35) return A; break;
    case 'dots': if ((z + y * 2) % 5 === 0 && r < .75 && v > .35) return A; break;
    case 'dotrows': if (z % 2 === 0 && Math.abs(v - .6) < .2) return A; break;
    case 'rainbow': if (Math.abs(v - .5) < .22) return A; if (r < .16 && v > .6) return _mix(c[0], '#000', .3); break;
    case 'parr': if (z % 3 === 1 && Math.abs(v - .5) < .26) return A; break;
    case 'half': return t < .32 ? c[3] : t < .5 && v > .35 ? A : col;
    case 'mask': if (t > .72) return A; break;
    case 'cheek': if (t > .66 && t < .8 && v > .25 && v < .7) return A; break;
    case 'clown': { const s = [.24, .52, .8].some(q => Math.abs(t - q) < .055); const e = [.24, .52, .8].some(q => Math.abs(t - q) < .13); return s ? '#ffffff' : e && r < .35 ? '#2a1a14' : col; }
    case 'eyeband': if (Math.abs(t - .78) < .07 || (t < .18)) return A; break;
    case 'wavy': if (v > .62 && (z + (y % 2)) % 3 === 0) return A; break;
    case 'crack': if (r < .24) return A; break;
    case 'crystal': if (r < .3) return A; if (r > .8) return c[3]; break;
    case 'flame': return (y + z) % 3 === 0 ? c[3] : r < .2 ? A : col;
  }
  return col;
}
function _mix(a, b, t) { return '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString(); }

function finnyFish(v, m) {
  const { n, h, w, c } = m, x = m.x || [], has = e => x.includes(e), prof = PROF[m.b] || PROF.oval, glow = has('glow');
  const top = [], bot = [], wid = [];
  for (let z = 0; z < n; z++) {
    const t = z / (n - 1), k = prof(t); const hh = Math.max(1, Math.round(h * k)); const ww = Math.max(1, 2 * Math.round((w * Math.min(1, k * (m.b === 'cat' || m.b === 'whale' ? 1.05 : .95)) - 1) / 2) + 1);
    let y0 = -Math.floor(hh / 2); if (m.b === 'dragon') y0 += Math.round(Math.sin(t * 8) * 2);
    if (m.b === 'whale' || m.b === 'cat') y0 = -Math.floor(h / 2) + (t < .4 ? Math.round((.4 - t) * h * .7) : 0);
    top[z] = y0 + hh; bot[z] = y0; wid[z] = (ww - 1) / 2;
    for (let y = 0; y < hh; y++) for (let xx = -wid[z]; xx <= wid[z]; xx++) {
      if (hh > 2 && ww > 2 && (y === 0 || y === hh - 1) && Math.abs(xx) === wid[z]) continue;
      const vv = hh === 1 ? .5 : y / (hh - 1); const col = pattern(m.p, c, Math.abs(xx), y + 20, z, vv, t, n, h);
      v.set(xx, y0 + y, z, col);
      if (glow && (m.p === 'crack' || m.p === 'crystal') && col === c[4] && Math.abs(xx) === wid[z]) v.lit(xx * 1.03, y0 + y + .15, z, 1.02, .7, .7, c[4]);
    }
  }
  const F = c[3], mid = Math.round(h * .5);
  // 꼬리
  const ty = Math.round((top[0] + bot[0]) / 2), th = Math.max(2, Math.round(h * .55)), T = (y, z, q = F) => v.set(0, y, z, q);
  switch (m.t) {
    case 'fork': for (let i = 1; i <= th; i++) { T(ty + i - 1, -i); T(ty - i, -i); if (i < th) { T(ty + i - 1, -i - 1); T(ty - i, -i - 1); } } T(ty, -1); T(ty - 1, -1); break;
    case 'fan': for (let i = 1; i <= Math.max(2, th - 1); i++) for (let y = -i; y < i; y++) T(ty + y, -i, (y + i) % 2 ? F : _mix(F, '#fff', .18)); break;
    case 'lun': for (let i = 1; i <= th + 1; i++) { T(ty + i - 1, -Math.ceil(i * .6)); T(ty - i, -Math.ceil(i * .6)); } T(ty, -1); break;
    case 'shark': for (let i = 1; i <= th + 2; i++) { T(ty + i - 1, -Math.ceil(i * .75)); T(ty + i - 1, -Math.ceil(i * .75) - 1); if (i <= th * .7) { T(ty - i, -i); T(ty - i, -i - 1); } } T(ty, -1); break;
    case 'point': T(ty, -1); T(ty, -2); break;
    case 'trail': for (let i = 1; i <= th + 3; i++) for (let y = -Math.ceil(i * .7); y <= Math.ceil(i * .7); y++) if (i < th || (y + 40) % 3 !== 0) T(ty + y, -i, i > th ? c[4] : F); break;
    case 'fluke': for (let i = 1; i <= Math.ceil(w * .9); i++) for (const s of [-1, 1]) { v.set(s * i, ty, -Math.ceil(i * .5) - 1, F); v.set(s * i, ty, -Math.ceil(i * .5), F); } v.set(0, ty, -1, F); break;
  }
  // 등지느러미
  const D = (z, hh, q = F) => { if (z < 0 || z >= n) return; for (let i = 0; i < hh; i++) v.set(0, top[z] + i, z, q); };
  const zc = Math.round(n * .55);
  switch (m.d) {
    case 'std': for (let i = -1; i <= 1; i++) D(zc + i, i === 1 ? 1 : 2); break;
    case 'long': for (let z = Math.round(n * .25); z < n * .72; z++) D(z, z % 3 ? 1 : 2); break;
    case 'spike': for (let z = Math.round(n * .3); z < n * .72; z++) D(z, z % 2 ? 1 : 2); break;
    case 'two': D(zc + 1, 2); D(zc, 1); D(zc - 4, 2); D(zc - 5, 1); break;
    case 'sail': for (let i = -2; i <= 2; i++) D(zc + i, 3 - (i < 0 ? 0 : i > 1 ? 1 : 0)); break;
    case 'giant': for (let z = Math.round(n * .25); z < n * .8; z++) { const q = (z - n * .25) / (n * .55); D(z, Math.max(1, Math.round(h * .95 * Math.sin(Math.PI * (.25 + q * .65)))), z % 2 ? F : c[4]); } break;
    case 'shark': { const s = Math.max(2, Math.round(h * .6)); for (let i = 0; i < s; i++) for (let y = 0; y < s - i; y++) v.set(0, top[Math.min(n - 1, zc - 1 + i)] + y - (i ? 0 : 0), zc - 1 + i - Math.floor(y / 2), F); break; }
    case 'back': for (let i = 0; i < 3; i++) D(Math.round(n * .18) + i, 2 - (i === 2 ? 1 : 0)); break;
    case 'ribbon': for (let z = 1; z < n * .85; z++) D(z, 1); break;
    case 'trail': for (let i = 0; i < 6; i++) { v.set(0, top[Math.max(0, zc - i)] + Math.floor(i / 1.5), zc - i, F); v.set(0, bot[Math.max(0, zc - i)] - 1 - Math.floor(i / 1.5), zc - i, F); } break;
    case 'quill': for (let z = Math.round(n * .3); z < n * .8; z += 1) if (z % 2) v.add(0, top[z], z, .35, h * .85, .35, z % 4 === 1 ? F : c[4]); break;
  }
  // 배지느러미
  if (!['eel', 'ribbon'].includes(m.b) && m.b !== 'puffer') { const z = Math.round(n * .3); v.set(0, bot[z] - 1, z, F); v.set(0, bot[z + 1] - 1, z + 1, F); if (h > 5) v.set(0, bot[z] - 2, z, F); }
  // 가슴지느러미
  const pz = Math.round(n * .66), pw = wid[pz] + .6, py = bot[pz] + Math.max(0, Math.floor((top[pz] - bot[pz]) * .3));
  const big = ['shark', 'dolphin', 'whale', 'dragon'].includes(m.b), pl = big ? h * .55 : 1.2 + h * .12;
  for (const s of [-1, 1]) {
    if (m.b === 'ribbon') { v.add(s * (wid[pz] + .55), py + 1, pz, .15, 1, 1.6, F); continue; }
    v.add(s * (pw + pl / 2 - .2), py, pz - .4, pl, .5, big ? 2.4 : 1.8, F, s * .45);
    if (has('quillfin')) for (let i = 0; i < 4; i++) v.add(s * (pw + 1.4), py - 1 + i, pz - 1 - i * .5, 3.4, .4, .5, i % 2 ? F : c[4], s * (.5 + i * .12));
    if (has('lobefin')) { v.add(s * (pw + .5), py - 1, pz - 2, 1.4, 1.4, 1.4, F); v.add(s * (pw + .3), bot[4] - 1, 5, 1.2, 1.6, 1.4, F); }
  }
  // 눈
  const ez = n - (n > 18 ? 5 : n > 13 ? 4 : 3), ew = wid[ez] + .5, eh = top[ez] - bot[ez], ey = bot[ez] + eh * (m.b === 'whale' ? .35 : .55);
  const es = m.b === 'whale' ? 1 : Math.max(1, Math.min(1.7, h * .2)), red = has('redeye') || has('glow');
  for (const s of [-1, 1]) {
    v.add(s * ew, ey, ez, .3, es, es, has('greeneye') ? '#b9ff7a' : red ? '#2a0d12' : '#ffffff');
    if (red) v.lit(s * (ew + .1), ey + es * .2, ez + .1, .3, es * .6, es * .6, has('glow') && !has('redeye') ? c[4] : '#ff2f3f');
    else { v.add(s * (ew + .1), ey + .02, ez + .1, .3, es * .72, es * .72, '#14181d'); v.add(s * (ew + .2), ey + es * .5, ez + .25, .16, es * .28, es * .28, '#ffffff'); }
    if (m.b !== 'whale' && h > 4 && !has('gill')) v.add(s * (ew - .05), ey - es * .55, ez + .9, .25, es * .4, es * .5, '#ff9fae'); // 볼터치
  }
  // 입
  const mz = n - 1, mw = wid[mz] * 2 + 1; v.add(0, bot[mz] + (top[mz] - bot[mz]) * .3, mz + .5, mw * .7, .3, .2, '#3a2226');
  // 추가 장식
  if (has('whisker')) for (const s of [-1, 1]) { v.add(s * (wid[mz] + .5), bot[mz], mz + .8, .25, .25, 2.6, _mix(c[0], '#000', .25), s * .6); v.add(s * (wid[mz] + .2), bot[mz] - .9, mz, .25, 1.1, .25, _mix(c[0], '#000', .25)); }
  if (has('whisker2')) for (const s of [-1, 1]) v.add(s * (wid[mz] + 1.6), bot[mz] + 1, mz, 3.6, .25, .25, _mix(c[0], '#000', .25), s * .5);
  if (has('jaw')) v.add(0, bot[mz] - .1, mz + .6, mw * .8, .8, 1, c[2]);
  if (has('jaw2')) v.add(0, bot[mz] + .3, mz + .9, mw * 1.05, .9, 1, c[1]);
  if (has('upjaw')) { v.add(0, bot[mz] + .4, mz + .6, .9, 1.3, .7, c[1]); }
  if (has('hook')) { v.add(0, bot[mz], mz + 1, 1.2, .8, 1.6, c[4]); v.add(0, bot[mz] + .7, mz + 1.6, .8, .8, .6, c[4]); }
  if (has('longjaw')) { v.add(0, bot[mz] + .1, mz + 1.6, 1.3, .6, 3, c[2]); v.add(0, bot[mz] + .8, mz + 1.5, 1.1, .6, 2.6, c[0]); }
  if (has('snout')) v.add(0, bot[mz] + .5, mz + 1.4, 1.4, .8, 2.6, c[0]);
  if (has('snoutpig')) v.add(0, bot[mz] + .3, mz + 1, .9, .8, 1.6, c[3]);
  if (has('beak')) { v.add(0, bot[mz] + .2, mz + 1.3, 1.8, .7, 2.4, c[1]); v.add(0, bot[mz] - .3, mz + 1.1, 1.6, .5, 2, c[2]); }
  if (has('bill')) { v.add(0, bot[mz] + .6, mz + 3, .8, .5, 6, c[0]); v.add(0, bot[mz] + .7, mz + 6.6, .4, .3, 2.4, c[4]); }
  if (has('bigbill')) v.add(0, bot[mz] + .5, mz + 4, 1.4, .6, 8, c[4]);
  if (has('horn')) { v.add(.5, top[mz] - 1, mz + 4, .7, .7, 9, '#f3ead2'); v.add(.5, top[mz] - .9, mz + 9.5, .4, .4, 3, '#fffaf0'); }
  if (has('chin')) v.add(0, bot[mz] - 1, mz - .3, .3, 1.1, .3, c[0]);
  if (has('earspot')) for (const s of [-1, 1]) v.add(s * (wid[ez - 2] + .5), ey, ez - 2.2, .25, 1.1, 1.1, '#38e0c0');
  if (has('gill')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v.add(s * (wid[ez - 3 - i] + .5), bot[ez - 3] + 1.4, ez - 2.4 - i * 1, .2, eh * .4, .35, _mix(c[0], '#000', .4));
  if (has('teeth')) for (let i = -wid[mz]; i <= wid[mz]; i++) { v.add(i, bot[mz] - .1, mz + .65, .4, .6, .4, '#ffffff'); if (h > 5) v.add(i + .4, bot[mz] + .8, mz + .65, .4, .6, .4, '#ffffff'); }
  if (has('scute')) for (let z = 3; z < n - 5; z += 3) { v.add(0, top[z], z, .9, .8, 1.3, c[4]); for (const s of [-1, 1]) v.add(s * (wid[z] + .6), bot[z] + (top[z] - bot[z]) * .5, z, .5, .8, 1.2, c[4]); }
  if (has('thorn')) for (let z = 1; z < n; z += 2) for (const s of [-1, 0, 1]) v.add(s * (wid[z] * .9 + (s ? .7 : 0)), s ? 1 : top[z], z, s ? .9 : .4, s ? .4 : .9, .4, '#fff7dd');
  if (has('finlet')) for (let z = 1; z < n * .35; z++) if (z % 2) { v.add(0, top[z], z, .3, .7, .5, F); v.add(0, bot[z] - .7, z, .3, .7, .5, F); }
  if (has('lure')) { v.add(0, top[n - 4], n - 4, .4, 3, .4, c[0]); v.add(0, top[n - 4] + 2.7, n - 2, .4, .4, 4, c[0]); v.lit(0, top[n - 4] + 1.4, n + .4, 1.5, 1.5, 1.5, '#fff27a'); }
  if (has('nose')) v.add(0, bot[mz] + 1.3, mz + .9, 2.2, 2, 1.6, c[3]);
  if (has('frown')) v.add(0, bot[mz] + .2, mz + .7, mw * 1.1, .5, .6, c[4]);
  if (has('crest')) for (let i = 0; i < 4; i++) v.add(0, top[n - 3], n - 2 - i, .3, 4 - i * .7, .4, F);
  if (has('crown')) { const y = top[n - 6]; v.lit(0, y, n - 6, 3.4, 1, 3.4, '#ffe45c'); for (const [a, b] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) v.lit(a, y + 1, n - 6 + b, .8, 1.2, .8, '#ffe45c'); v.lit(0, y + 1, n - 4.5, .9, .9, .5, '#ff4d5e'); }
  if (has('crystal')) for (let i = 0; i < 5; i++) v.lit((i % 2 - .5) * w * .5, top[4 + i * 2] - .2, 4 + i * 2, .8, 1.5 + (i % 3) * .6, .8, '#dffaff');
  if (has('scar')) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v.lit(s * (wid[12] + .52), 0 + i, 12 + i, .12, 1, .5, '#ff3344');
  if (has('rune')) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = 5 + i * 3; v.lit(s * (wid[z] + .55), bot[z] + (top[z] - bot[z]) * .5 + Math.sin(i * 1.7), z, .15, 1.4, .6, c[4]); v.lit(s * (wid[z] + .55), bot[z] + (top[z] - bot[z]) * .5 + .6 + Math.sin(i * 1.7), z, .15, .5, 1.6, '#7cf0ff'); }
}

const BODY = {
  flat(v, m) { // 넙치류: 납작하고 두 눈이 윗면에 몰려 있다
    const { n, w, c } = m;
    for (let z = 0; z < n; z++) { const k = Math.pow(Math.sin(Math.PI * Math.min(1, .1 + z / (n - 1) * .84)), .7), r = Math.round((w - 1) / 2 * k);
      for (let x = -r; x <= r; x++) { v.set(x, 0, z, c[2]); v.set(x, 1, z, pattern(m.p, c, x + 9, 1, z, .6, z / n, n, 2)); }
      if (z > 0 && z < n - 2) { v.add(r + 1, .6, z, 1, .5, .9, c[3]); v.add(-r - 1, .6, z, 1, .5, .9, c[3]); } }
    for (let i = 1; i < 4; i++) for (let x = -i; x <= i; x++) v.set(x, 1, -i, c[3]);
    for (const x of [-.4, 1.6]) { v.add(x, 2, n - 3, 1.3, .8, 1.3, '#fff'); v.add(x, 2.5, n - 2.8, .8, .45, .9, '#14181d'); }
    v.add(-1.2, 1, n - .3, 1.5, .5, .5, '#3a2226');
  },
  ray(v, m) {
    const c = m.c;
    for (let z = -5; z <= 5; z++) { const r = Math.round(11 * (1 - Math.abs(z - 1) / 6.5)); for (let x = -r; x <= r; x++) { const y = Math.round(Math.pow(Math.abs(x) / 11, 2) * 2); v.set(x, y, z - Math.round(Math.abs(x) * .25), Math.abs(x) > 3 && Math.abs(x) < 6 && z > 1 ? c[4] : hash3(x, 1, z) < .12 ? c[1] : c[0]); if (Math.abs(x) < r) v.set(x, y - 1, z - Math.round(Math.abs(x) * .25), c[2]); } }
    for (let z = -3; z <= 4; z++) for (let x = -1; x <= 1; x++) v.set(x, 1, z, c[0]);
    for (let i = 0; i < 9; i++) v.add(0, 0, -6 - i, .6, .5, 1, c[3]);
    for (const s of [-1, 1]) { v.add(s * 1.8, -.2, 6.6, .9, .9, 3, c[3]); v.add(s * 2.6, .5, 4.4, .5, 1, 1, '#fff'); v.add(s * 2.75, .6, 4.5, .4, .7, .7, '#14181d'); }
  },
  octo(v, m) {
    const c = m.c, K = (m.x || []).includes('kraken'), g = (m.x || []).includes('glow'), R = K ? 4 : 3;
    for (let y = 0; y < R * 2 + 2; y++) for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) { const d = Math.hypot(x, z * 1.05, (y - R) * .85); if (d < R + .45) v.set(x, y + 2, z, hash3(x, y, z) < .14 ? c[4] : y > R * 1.3 ? c[0] : c[1]); }
    const legs = 8, L = K ? 12 : 8;
    for (let i = 0; i < legs; i++) { const a = (i + .5) / legs * Math.PI * 2; for (let j = 0; j < L; j++) { const r = R * .7 + j * .95, y = 2 - Math.sin(j / L * Math.PI) * 2.4 + (j > L * .65 ? (j - L * .65) * (K ? 1.5 : .8) : 0), s = 1.7 - j / L * 1; const aa = a + Math.sin(j * .55 + i) * .22;
      v.add(Math.cos(aa) * r, y, Math.sin(aa) * r, s, s, s, j % 2 ? c[1] : c[0]); if (j % 2) v.add(Math.cos(aa) * r, y - .2, Math.sin(aa) * r, s * .7, .3, s * .7, c[4]); if (g && j === L - 1) v.lit(Math.cos(aa) * r, y + .3, Math.sin(aa) * r, .9, .9, .9, '#8ff2ff'); } }
    for (const s of [-1, 1]) { const ex = s * R * .55; v.add(ex, R + 1.6, R + .3, 1.7, 1.9, .5, K ? '#0b1b3a' : '#fff'); if (K) v.lit(ex, R + 2, R + .55, 1.1, 1.1, .3, '#fff27a'); else { v.add(ex, R + 1.7, R + .5, 1.1, 1.3, .4, '#14181d'); v.add(ex + .3, R + 2.5, R + .7, .4, .4, .2, '#fff'); } }
    if (K) for (const s of [-1, 1]) { v.lit(s * 2, R * 2 + 3.4, 0, 1, 2.4, 1, '#bff6ff'); v.lit(s * 3.2, R * 2 + 2, 0, 1, 1.6, 1, '#8fe6ff'); } else v.add(0, R + .8, R + .6, 1, .8, .8, c[2]);
  },
  squid(v, m) {
    const c = m.c, big = (m.x || []).includes('big'), n = big ? 13 : 10;
    for (let z = 0; z < n; z++) { const r = Math.min(2, Math.floor(z / 2.5)); const q = n - 1 - z; for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) if (!(r > 1 && Math.abs(x) === r && Math.abs(y) === r)) v.set(x, y, z, hash3(x, y, z) < .16 ? c[4] : y > 0 ? c[0] : y < 0 ? c[2] : c[1]); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let j = 1; j <= 4 - Math.abs(i - 1.5); j++) v.set(s * (j + (i > 1 ? 1 : 0)), 0, i + 1, c[3]);
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = n; z < n + 3; z++) v.set(x, y, z, c[1]);
    for (const s of [-1, 1]) { v.add(s * 1.6, -.2, n + 1.2, .4, 1.6, 1.6, '#fff'); v.add(s * 1.75, 0, n + 1.3, .4, 1.1, 1.1, big ? '#5a0d18' : '#14181d'); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, L = i % 4 === 0 ? (big ? 12 : 8) : 5; for (let j = 0; j < L; j++) v.add(Math.cos(a) * (1.1 + j * .12), Math.sin(a) * (1.1 + j * .1) + .2, n + 3 + j, j === L - 1 && L > 5 ? 1.1 : .6, .6, 1, j % 2 ? c[0] : c[3]); }
  },
  cuttle(v, m) {
    const c = m.c; for (let z = 0; z < 11; z++) { const r = Math.round(3 * Math.pow(Math.sin(Math.PI * (.12 + z / 11 * .75)), .6)); for (let x = -r; x <= r; x++) { v.set(x, 1, z, z % 3 === 0 ? c[4] : c[0]); v.set(x, 0, z, c[1]); if (Math.abs(x) < r) v.set(x, -1, z, c[2]); } for (const s of [-1, 1]) v.add(s * (r + 1), .3, z, 1.2, .35, 1, z % 2 ? c[3] : '#fff'); }
    for (let x = -2; x <= 2; x++) for (let z = 11; z < 14; z++) { v.set(x, 0, z, c[1]); v.set(x, 1, z, c[0]); }
    for (const s of [-1, 1]) { v.add(s * 2.6, .3, 12.2, .4, 1.4, 1.5, '#ffe9a8'); v.add(s * 2.75, .7, 12.2, .4, .5, 1.3, '#14181d'); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) v.add(-2 + i * .8, .5 - j * .3, 14 + j, .6, .6, 1, j % 2 ? c[1] : c[4]);
  },
  crab(v, m) {
    const c = m.c, X = m.x || [], long = X.includes('longleg'), W = X.includes('paddle') ? 5 : 4;
    for (let x = -W; x <= W; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) + Math.abs(z) > W + 1.5) continue; v.set(x, 0, z, c[2]); v.set(x, 1, z, hash3(x, 5, z) < .2 ? c[4] : c[1]); if (Math.abs(x) < W - 1 && Math.abs(z) < 3) v.set(x, 2, z, hash3(x, 6, z) < .2 ? c[4] : c[0]); }
    if (X.includes('paddle')) for (const s of [-1, 1]) v.add(s * (W + 1.2), 1, .6, 2, .7, .8, c[4]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const L = long ? 7 : 4, z = -2.6 + i * 1.5; for (let j = 0; j < L; j++) v.add(s * (W + .3 + j * .95), 1.2 + Math.sin(j / (L - 1) * Math.PI) * (long ? 2.6 : 1.3) - j / L * 1.8, z + (i - 1.5) * j * .22, 1.1, long ? .8 : .9, .9, j === L - 1 ? c[4] : j % 2 ? c[1] : c[3]); }
      v.add(s * (W - .4), .8, 3.8, 1.3, 1.2, 2.2, c[3]); v.add(s * (W - .2), .6, 6, 2.6, 2.2, 2.4, c[1]); v.add(s * (W + .6), .9, 7.8, .8, 1.4, 1.8, c[3]); v.add(s * (W - 1), .9, 7.8, .8, 1.4, 1.8, c[3]);
      v.add(s * 1.2, 2, 3.4, .4, 1.6, .4, c[3]); v.add(s * 1.2, 3.4, 3.5, 1.1, 1.1, 1.1, '#fff'); v.add(s * 1.2, 3.5, 3.9, .7, .75, .6, '#14181d');
    }
    if (X.includes('thorn')) for (let i = 0; i < 7; i++) v.add(-3 + i, 3, (i % 3) - 1, .5, .9, .5, c[4]);
    if (X.includes('glow')) for (let i = 0; i < 6; i++) v.lit(-2.5 + i, 2.95, (i % 3) - 1, .9, .15, .8, c[4]);
  },
  jelly(v, m) {
    const c = m.c, g = (m.x || []).includes('glow');
    for (let y = 0; y < 5; y++) { const r = [4, 4, 4, 3, 2][y]; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z); if (d < r + .4 && (d > r - 1.4 || y > 3)) v.set(x, y + 8, z, y === 0 ? c[3] : (x + z + 20) % 4 === 0 ? c[4] : c[0]); } }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; for (let j = 0; j < 8 - i % 3; j++) (g && j % 2 ? v.lit : v.add).call(v, Math.cos(a) * 3.2 + Math.sin(j + i) * .5, 7.2 - j, Math.sin(a) * 3.2, .5, 1, .5, j % 2 ? c[1] : c[3]); }
    for (let j = 0; j < 6; j++) { v.add(-.8, 7 - j, 0, 1.2, 1, 1.2, c[2]); v.add(.9, 7 - j, .5, 1, 1, 1, c[3]); }
    for (const s of [-1, 1]) { v.add(s * 1.5, 9, 4.6, .9, 1.1, .3, '#22304a'); v.add(s * 1.35, 9.6, 4.7, .3, .3, .3, '#fff'); } if (g) for (let i = 0; i < 6; i++) v.lit(Math.cos(i) * 3, 11.2, Math.sin(i) * 3, .8, .8, .8, c[1]);
  },
  turtle(v, m) {
    const c = m.c;
    for (let y = 0; y < 4; y++) { const r = [5, 5, 4, 2.4][y]; for (let x = -5; x <= 5; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, z * .82) < r + .2) v.set(x, y, z, y === 0 ? c[2] : (x + 20) % 4 === 0 || (z + 21) % 4 === 0 ? c[4] : c[1]); }
    for (let x = -1; x <= 1; x++) for (let y = 0; y < 3; y++) for (let z = 6; z < 10; z++) v.set(x, y, z, hash3(x, y, z) < .25 ? c[4] : c[3]);
    for (const s of [-1, 1]) { v.add(s * 1.6, 1.3, 8.4, .3, 1.2, 1.2, '#fff'); v.add(s * 1.75, 1.35, 8.5, .3, .85, .85, '#14181d'); v.add(s * 7, .4, 3.4, 6.5, .8, 2.6, c[3], s * .5); v.add(s * 9.2, .4, 1.8, 2.6, .8, 2, c[0], s * .7); v.add(s * 4.6, .4, -5.4, 3.4, .8, 2, c[3], s * -.6 + Math.PI); }
    v.add(0, .4, -6.8, 1, .6, 1.6, c[3]);
  },
  mola(v, m) {
    const c = m.c; for (let z = 0; z < 11; z++) for (let y = -5; y <= 5; y++) if (Math.hypot(z - 5, y) < 5.7) for (let x = -1; x <= 1; x++) if (Math.hypot(z - 5, y) < 5.7 - Math.abs(x) * .9) v.set(x, y, z, y < -2 ? c[2] : hash3(x, y, z) < .18 ? c[4] : y > 2 ? c[0] : c[1]);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3 - Math.floor(i / 2.5); j++) { v.set(0, 6 + i - 1, 1 + j, c[3]); v.set(0, -6 - i + 1, 1 + j, c[3]); }
    for (let y = -4; y <= 4; y++) v.set(0, y, -1, y % 2 ? c[3] : c[4]);
    for (const s of [-1, 1]) { v.add(s * 1.5, .8, 8, .4, 1.7, 1.7, '#fff'); v.add(s * 1.65, 1, 8.1, .4, 1.1, 1.1, '#14181d'); v.add(s * 2, -1.2, 5, .4, 1.6, 2, c[3]); } v.add(0, -.6, 10.6, 1.4, 1.2, .8, '#ffc9c0');
  },
  dragon(v, m) {
    finnyFish(v, { ...m, p: 'flame', t: 'trail', d: 'spike', x: ['glow', 'teeth', 'longjaw'] }); const c = m.c, n = m.n;
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) v.add(s * 1.6, 5 + i, n - 5 - i * 1.1, .9, 1.2, 1.2, i > 2 ? c[4] : '#3a0f0f'); // 뿔
      for (let i = 0; i < 7; i++) { v.add(s * (3 + i * 1.1), 2 + i * .75, n * .55 - i * .5, 1.3, .7, 5.5 - i * .5, i % 2 ? c[1] : c[3]); if (i % 2 === 0) v.lit(s * (3 + i * 1.1), 2.75 + i * .75, n * .55 - i * .5, .4, .15, 4.6 - i * .5, c[4]); }
      v.add(s * 2.2, 0, n + 1, .3, .3, 5, c[3], s * .5); }
    for (let i = 0; i < 7; i++) v.lit(0, 3.2 + Math.sin((3 + i * 3) / 27 * 8) * 2, 3 + i * 3, 1.1, 1.8, 1.1, i % 2 ? '#ffd23f' : '#ff8a1f');
  },
};
BODY.whale = (v, m) => { finnyFish(v, { ...m, t: 'fluke', d: 'back', p: 'none' }); const c = m.c; for (let i = 0; i < 6; i++) v.add(0, -m.h / 2 - .25 + .2, 14 + i * 2, m.w - 2 - (i % 2), .3, .7, c[2]); for (let i = 0; i < 12; i++) v.lit((hash3(i, 1, 2) - .5) * m.w * .8, m.h / 2 + .05, 5 + i * 1.9, .8, .4, .8, i % 2 ? c[4] : '#7cf0ff'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) v.lit(s * 3, m.h / 2 - .2, 22 - i * 4, .9, 2.4 - i * .4, .9, '#d9a8ff'); };

function makeFish(f) {
  const v = new Vox(); (BODY[f.m.b] || finnyFish)(v, f.m); const g = v.build(true); g.userData.fish = f;
  if (['crab', 'octo', 'turtle', 'jelly'].includes(f.m.b)) g.userData.swim.amp.value = .25; if (['eel', 'ribbon', 'dragon'].includes(f.m.b)) g.userData.swim.amp.value = 1.7; if (f.m.b === 'puffer' || f.m.b === 'mola') g.userData.swim.amp.value = .5;
  return g;
}
const fishVisLen = (f, l) => f.boss ? 5 + 6 * Math.min(1.2, l / 3000) + (l - f.l[0]) / (f.l[1] - f.l[0]) * 1.5 : Math.min(5, .5 * Math.pow(Math.max(8, l) / 18, .56));

// ───────── 루어 · 낚싯대 · 캐릭터 · 보트 ─────────
function makeLure(id) {
  const v = new Vox();
  if (id === 'spoon') { for (let z = 0; z < 7; z++) { const r = [0, 1, 1, 1, 1, 1, 0][z]; for (let x = -r; x <= r; x++) v.set(x, 0, z, x + z & 1 ? '#dfe7ec' : '#b9c7d0'); } v.add(0, 1, 3, 1, .3, 3, '#ff5a4d'); }
  if (id === 'minnow') finnyFish(v, { b: 'torp', n: 9, h: 4, w: 3, c: ['#2b7fd0', '#8fd0ff', '#ffffff', '#ffb52e', '#ff5a4d'], p: 'stripeH', t: 'fork', d: 'std' });
  if (id === 'worm') for (let z = 0; z < 10; z++) { const y = Math.round(Math.sin(z * .9) * 1.2); v.add(0, y, z, 1.7, 1.7, 1.1, z % 3 === 1 ? '#ffb3c0' : '#e8637c'); if (z === 9) for (const s of [-1, 1]) v.add(s * .5, y + .9, 9.6, .4, .5, .3, '#14181d'); }
  if (id === 'shiny') { for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) for (let z = -3; z <= 3; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) * .7 < 2.6) v.set(x, y, z, ['#ff7ad1', '#7ae0ff', '#fff27a'][(x + y + z + 30) % 3]); v.lit(0, 2.5, 0, .8, .8, .8, '#fff'); v.lit(1.6, 1, 1.5, .6, .6, .6, '#fff'); }
  if (id === 'rare') { for (let z = 0; z < 6; z++) for (let x = -1; x <= 1; x++) for (let y = 0; y < 2; y++) v.set(x, y, z, z % 2 ? '#7c4dff' : '#b28bff'); v.lit(0, 2, 2.5, 1.4, 1, 2.4, '#7cf0ff'); for (const s of [-1, 1]) v.add(s * 2.3, .8, 2, 2, .4, 2.6, '#e2d4ff', s * .4); }
  if (id === 'legend') { for (const [x, y] of [[0, 3], [0, 2], [-1, 1], [0, 1], [1, 1], [-3, 1], [-2, 1], [2, 1], [3, 1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, -1], [0, -1], [1, -1], [-2, -2], [-1, -2], [1, -2], [2, -2]]) { v.set(x, y, 0, '#ffc21f'); v.lit(x, y + .15, .5, .8, .7, .25, '#ffe45c'); } v.lit(0, .3, .7, 1, 1, .3, '#ff5e7a'); }
  v.add(0, -1.4, -.6, .25, 1.4, .25, '#5a6570'); v.add(0, -1.6, -.2, .25, .3, 1, '#5a6570');
  return v.build();
}
function makeRod(R) { // 마디마다 휘어지는 낚싯대. +y 방향으로 뻗는다
  const g = new THREE.Group(), segs = []; let parent = g; const N = 7, L = .42; const tier = RODS.indexOf(R);
  const handle = new Geo(); handle.box(0, -.35, 0, .11, .5, .11, R.c[1]); handle.box(0, -.4, 0, .14, .1, .14, R.c[2]); handle.box(0, .12, 0, .13, .06, .13, R.c[2]);
  handle.box(.13, -.05, 0, .16, .2, .2, tier > 2 ? '#ffd23f' : '#5b6670'); handle.box(.24, 0, .1, .05, .06, .2, '#2b3440'); if (tier > 1) handle.box(0, .2, 0, .15, .05, .15, R.c[1]);
  g.add(geoMesh(handle));
  for (let i = 0; i < N; i++) {
    const s = new THREE.Group(); s.position.y = i ? L : .15; const q = new Geo(), w = .075 - i * .0075; q.box(0, 0, 0, w, L + .01, w, i % 2 ? R.c[0] : tier ? _mix(R.c[0], R.c[1], .5) : R.c[1]); q.box(0, L - .05, .04, w + .03, .035, .08, R.c[2]);
    s.add(geoMesh(q)); if (tier === 4) { const l = new Geo(); l.box(0, .1, 0, w + .02, .06, w + .02, i % 2 ? '#ff7a94' : '#fff3a0', { jit: 0 }); s.add(new THREE.Mesh(l.build(), glowMat)); }
    parent.add(s); segs.push(s); parent = s;
  }
  const tip = new THREE.Object3D(); tip.position.y = L; parent.add(tip); g.userData = { segs, tip }; return g;
}
function hull(q, L, W, H, col, dark, inside) { // 뱃머리(+z)가 좁아지는 선체
  const n = Math.round(L / .4); for (let i = 0; i < n; i++) { const t = i / (n - 1), z = -L / 2 + (i + .5) * L / n, k = t > .62 ? 1 - Math.pow((t - .62) / .38, 1.6) * .85 : t < .08 ? .9 : 1, w = W * k, up = t > .6 ? (t - .6) * H * .9 : 0;
    q.box(0, -.32, z, w * .72, .22, L / n + .005, dark); q.box(0, -.12, z, w * .94, .16, L / n + .005, dark);
    for (const s of [-1, 1]) q.box(s * (w / 2 - .06), .02, z, .13, H + up, L / n + .005, col); if (w > .5) q.box(0, .02, z, w - .2, .06, L / n + .005, inside);
    for (const s of [-1, 1]) q.box(s * (w / 2 - .05), H + up, z, .2, .07, L / n + .005, inside); }
  q.box(0, .02, -L / 2 + .06, W * .88, H, .12, col); q.box(0, .02, L / 2 - .02, W * .24, H * 1.42, .16, col);
}
function makeBoat(B, color) {
  const g = new THREE.Group(), q = new Geo(), l = new Geo(), i = BOATS.indexOf(B); const col = color || B.color, dk = _mix(col, '#1c2733', .4);
  const S = [[3.6, 1.5, .42, 0], [4.6, 1.9, .5, -.3], [5.4, 1.8, .42, -.5], [7.6, 2.8, .8, 1.7], [6.4, 2.2, .55, -.4]][i], [L, W, H] = S;
  let seat = [0, .1, S[3]], fishSpot = [0, .1, L * .18];
  if (i === 0) { hull(q, L, W, H, col, dk, '#d8b07a'); q.box(0, .2, .5, W - .2, .1, .4, '#c99a5e'); q.box(0, .2, -.7, W - .2, .1, .4, '#c99a5e'); for (const s of [-1, 1]) { const o = new THREE.Group(), r = new Geo(); r.box(s * .55, 0, 0, 1.7, .07, .07, '#e6c491'); r.box(s * 1.45, -.08, 0, .5, .24, .06, '#f3dcae'); o.add(geoMesh(r)); o.position.set(s * W * .48, H + .08, .1); g.add(o); (g.userData.oars ||= []).push(o); } q.box(0, .08, 1.15, .4, .3, .4, '#7fae55'); }
  if (i === 1) { hull(q, L, W, H, col, dk, '#f1ead9'); q.box(0, .08, -1.1, 1, .35, .5, '#ffffff'); q.box(0, .43, -1.1, 1, .08, .5, '#ffce3a'); q.box(0, .08, .35, .7, .7, .3, '#ffffff'); q.box(0, .78, .3, .72, .3, .06, '#9fdcff'); q.box(0, .1, -2.5, .5, .75, .4, '#2f3a46'); q.box(0, .7, -2.5, .55, .25, .5, '#ff5a4d'); for (const s of [-1, 1]) { q.box(s * .8, .5, -1.7, .08, 1.5, .08, '#c3ced6'); q.box(s * .85, .1, .1, .25, .35, .5, '#ff7a4a'); } }
  if (i === 2) { hull(q, L, W, H, col, dk, '#ffffff'); q.box(0, .3, 1.1, W * .8, .16, 1.6, col); q.box(0, .46, 1.2, .3, .03, 1.5, '#ffffff'); q.box(0, .42, .25, W * .74, .42, .1, '#7fd8ff'); q.box(0, .08, -.75, 1.2, .3, .45, '#2f3a46'); q.box(0, .38, -.95, 1.2, .4, .12, '#2f3a46'); for (const s of [-1, 1]) { q.box(s * .45, .05, -2.85, .4, .7, .5, '#2f3a46'); q.box(s * .45, .6, -2.85, .42, .16, .52, '#ffce3a'); q.box(s * .8, .4, -2.4, .1, .8, .3, col); } q.box(0, 1.15, -2.4, 1.8, .1, .55, col); }
  if (i === 3) { hull(q, L, W, H, col, '#c93a3a', '#cfa46a'); q.box(0, .08, -1.3, 1.9, 1.9, 1.9, '#f4f7fa'); q.box(0, 1.98, -1.3, 2.2, .16, 2.2, '#2f6fb5'); q.box(0, 1.1, -.33, 1.6, .6, .06, '#7fd0f5'); for (const s of [-1, 1]) q.box(s * .96, 1.1, -1.3, .06, .6, 1.3, '#7fd0f5'); q.box(0, 2.1, -1.8, .5, .7, .5, '#ff5a4d'); q.box(0, 2.6, -1.8, .54, .16, .54, '#2f3a46'); q.box(0, .1, 2.5, .12, 2.6, .12, '#8c9aa5'); q.box(0, 2.6, 1.7, .1, .1, 1.8, '#8c9aa5'); for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) q.box(s * 1.38, .3, -2 + k * 1.4, .12, .4, .4, '#2f3a46'); q.box(s * .9, .1, -2.9, .5, .5, .5, '#ffb52e'); } l.box(0, 2.72, 2.5, .24, .24, .24, '#fff2a0', { jit: 0 }); seat = [0, .12, .4]; fishSpot = [0, .12, 1.4]; }
  if (i === 4) { const gd = '#fff0a8'; hull(q, L, W, H, col, dk, gd); q.box(0, .35, 1.5, W * .72, .18, 1.6, col); q.box(0, .5, .45, W * .7, .45, .1, '#bdf0ff'); q.box(0, .08, -.8, 1, .4, .6, '#d8324a'); q.box(0, .45, -1.08, 1, .7, .14, '#d8324a'); q.box(0, 1.15, -1.08, 1.1, .12, .2, gd); for (const s of [-1, 1]) { q.box(s * .55, .1, -3.2, .45, .8, .5, dk); q.box(s * .55, .9, -3.2, .5, .14, .55, gd); q.box(s * .95, .5, -2.4, .12, 1.4, .12, gd); q.box(s * .95, 1.9, -2.4, .3, .3, .3, col); l.box(s * 1.08, .3, 0, .06, .1, 3.6, '#fff7c0', { jit: 0 }); }
    q.box(0, .85, 3.05, .5, .5, .5, col); for (const [a, b] of [[-.2, 0], [.2, 0], [0, .2], [0, -.2]]) q.box(a, 1.35, 3.05 + b, .13, .25, .13, gd); l.box(0, 1.0, 3.32, .2, .2, .04, '#ff4d6d', { jit: 0 }); }
  g.add(geoMesh(q)); if (l.p.length) { const m = new THREE.Mesh(l.build(), glowMat); g.add(m); }
  Object.assign(g.userData, { L, W, H, seat, fishSpot, boat: B }); return g;
}
const LINE_MODEL = R => { const q = new Geo(), g = new THREE.Group(); q.box(0, 0, 0, 1, .16, 1, '#5b4632'); q.box(0, .16, 0, .74, .7, .74, R.c); for (let i = 0; i < 4; i++) q.box(0, .22 + i * .16, 0, .8, .07, .8, _mix(R.c, '#234', i % 2 ? .12 : .28)); q.box(0, .86, 0, 1, .16, 1, '#5b4632'); q.box(.46, .4, .5, .06, .06, .5, R.c); g.add(geoMesh(q)); return g; };

// 메뉴 아이콘: 12x12 도트를 입체로 돌출시킨다
const ICON_PAL = { a: '#8a5a34', b: '#b87a45', y: '#ffce3a', o: '#ff9d2e', r: '#f0524f', w: '#ffffff', s: '#cfd9e2', k: '#33424f', g: '#4cbf67', d: '#2f9150', c: '#4cb8f5', n: '#2a7fc4', p: '#ff9fc0', v: '#9b6bff', t: '#ffd0a3' };
const ICONS = {
  bag: ['....aaaa....', '...a....a...', '..bbbbbbbb..', '.bbbbbbbbbb.', '.baaaaaaaab.', '.bbbbyybbbb.', '.bbbbyybbbb.', '.bggbbbbccb.', '.bggbbbbccb.', '.bbbbbbbbbb.', '..aaaaaaaa..', '............'],
  shop: ['.rrwwrrwwrr.', '.rrwwrrwwrr.', 'rrrwwrrwwrrr', 'rrrwwrrwwrrr', '.pp.pp.pp.p.', '.yyyyyyyyyy.', '.ycccyaaaay.', '.ycccyaaaay.', '.ycccyaayay.', '.yyyyyaaaay.', '.yyyyyaaaay.', 'kkkkkkkkkkkk'],
  book: ['............', '.nnnnnnnnnn.', '.ncccccccwn.', '.nccccccwwn.', '.nccywwycwn.', '.ncwwwwwcwn.', '.nccywwycwn.', '.nccccccwwn.', '.ncccccccwn.', '.nnnnnnnnwn.', '.wwwwwwwwwn.', '.nnnnnnnnnn.'],
  map: ['............', 'gg..ccc..yyy', 'ggggccccyyyy', 'gdggccccyyyy', 'gggwccccyryy', 'ggggwwccrrry', 'gggcccwwyryy', 'ggccccccywyy', 'ggggcccggyyy', 'gdggccgggyyy', 'gg..ccg..yyy', '............'],
  trophy: ['............', '..yyyyyyyy..', 'yyyywyyyyyyy', 'y.yywyyyyo.y', 'y.yywyyyyo.y', '.yyyyyyyoyy.', '...yyyyyo...', '....yyoo....', '.....yo.....', '.....yo.....', '...kkkkkk...', '...kkkkkk...'],
  boat: ['.....a......', '.....aww....', '.....awww...', '.....awwww..', '.....awwwww.', '.....a......', '.....a......', 'rrrrrrrrrrrr', '.rrrrrrrrrr.', '..aaaaaaaa..', 'cwccwccwccwc', 'nnnnnnnnnnnn'],
  face: ['............', '...aaaaaa...', '..aaaaaaaa..', '.aaaaaaaaaa.', '.aattttttaa.', '.atttttttta.', '.atkttttkta.', '.atkttttkta.', '..tpttttpt..', '..tttrrttt..', '...tttttt...', '..yyyyyyyy..'],
  gear: ['............', '....kkkk....', '.kkskssksk..', '.kssssssssk.', '..sskkkkss..', 'kssk....ksk.', 'kssk....ksk.', '..sskkkkss..', '.kssssssssk.', '.kkskssksk..', '....kkkk....', '............'],
  rod: ['..........kk', '.........kka', '........kk.a', '.......kk..a', '......kk...a', '.....bb....a', '....bb.....r', '...bb......r', '..aas......w', '.aass......w', 'aa..........', 'a...........'],
  coin: ['............', '....yyyy....', '..yyyyyyoo..', '..ywwyyyyo..', '.yywyyyyyoo.', '.yyyyooyyoo.', '.yyyyooyyoo.', '.yyyyyyyyoo.', '..yyyyyyoo..', '..yyyyyooo..', '....oooo....', '............'],
};
function makeIcon(name) { const v = new Vox(); ICONS[name].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { v.set(i, 11 - j, 0, ICON_PAL[ch]); v.set(i, 11 - j, -1, _mix(ICON_PAL[ch], '#000', .2)); } })); return v.build(); }

// ───────── 썸네일/미리보기 렌더러(보조 캔버스 1개를 공유) ─────────
const Studio = {
  cache: new Map(), live: null,
  init() {
    if (this.r) return; this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); this.r.setPixelRatio(1);
    this.scene = new THREE.Scene(); this.scene.add(new THREE.HemisphereLight('#ffffff', '#9fb8cc', 2)); const d = new THREE.DirectionalLight('#fff4dd', 2.2); d.position.set(2, 4, 5); this.scene.add(d);
    this.cam = new THREE.PerspectiveCamera(28, 1.4, .1, 60); this.stage = new THREE.Group(); this.scene.add(this.stage);
  },
  build(kind, id, color) {
    if (kind === 'fish') return makeFish(FISH_BY_ID[id]); if (kind === 'lure') return makeLure(id); if (kind === 'line') return LINE_MODEL(byId(LINES, id)); if (kind === 'icon') return makeIcon(id);
    if (kind === 'boat') return makeBoat(byId(BOATS, id), color); if (kind === 'me') return makePlayer(S.look); const r = makeRod(byId(RODS, id)); r.rotation.z = -.7; r.userData.segs.forEach(s => s.rotation.z = -.05); return r;
  },
  frame(obj) { // 화면에 꽉 차도록 정규화
    obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(obj), s = b.getSize(new V3()), c = b.getCenter(new V3()); const w = new THREE.Group(); obj.position.sub(c); w.add(obj); w.scale.setScalar(1 / Math.max(s.x, s.y * 1.25, s.z)); return w;
  },
  thumb(kind, id, color) {
    const k = kind + id + (color || ''); if (this.cache.has(k)) return this.cache.get(k); this.init();
    const o = this.frame(this.build(kind, id, color)); this.stage.clear(); this.stage.add(o);
    o.rotation.y = kind === 'fish' ? -Math.PI / 2 + .42 : kind === 'boat' ? .95 : kind === 'icon' ? -.35 : kind === 'lure' ? 1.05 : .4; o.rotation.x = kind === 'icon' ? .1 : 0;
    const sq = kind === 'icon', w = sq ? 96 : 200, h = sq ? 96 : 140; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.position.set(0, kind === 'boat' ? 1.1 : .45, sq ? 2.25 : kind === 'fish' ? 1.95 : 2.2); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix();
    this.r.render(this.scene, this.cam); const url = this.r.domElement.toDataURL(); this.dispose(); this.cache.set(k, url); if (this.live) this.remount(); return url;
  },
  dispose() { this.stage.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); this.stage.clear(); },
  // 회전 미리보기: el 안에 2D 캔버스를 만들고 매 프레임 복사한다
  show(el, kind, id, color) { this.init(); const cv = document.createElement('canvas'); el.replaceChildren(cv); this.live = { el, cv, kind, id, color, a: this.live && this.live.id === id ? this.live.a : kind === 'me' ? .35 : -1 }; this.remount(); },
  remount() { const L = this.live; this.dispose(); L.o = this.frame(this.build(L.kind, L.id, L.color)); this.stage.add(L.o); },
  tick(dt) {
    const L = this.live; if (!L) return; if (!L.cv.isConnected) { this.live = null; this.dispose(); return; }
    const w = Math.max(1, Math.round(L.el.clientWidth * 1.5)), h = Math.max(1, Math.round(L.el.clientHeight * 1.5)); if (L.cv.width !== w || L.cv.height !== h) { L.cv.width = w; L.cv.height = h; }
    L.a += dt * .8; if (L.kind === 'me') { this.sw = (this.sw || 0) + dt; L.a = angLerp(L.a - dt * .8, (UI.tab?.face === 'back' ? Math.PI : 0) + Math.sin(this.sw * .8) * .75, Math.min(1, dt * 5)); } L.o.rotation.y = L.a; const u = L.o.children[0].userData.swim; if (u) u.t.value += dt * 6;
    const s = this.r.getSize(new THREE.Vector2()); if (s.x !== w || s.y !== h) this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.position.set(0, .62, this.cam.aspect < 1.9 ? 2.3 : 2); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix(); this.r.render(this.scene, this.cam); const x = L.cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(this.r.domElement, 0, 0);
  },
};
