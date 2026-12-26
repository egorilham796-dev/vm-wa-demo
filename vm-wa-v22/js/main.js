/* V22 «Mission Motivation»: одна картинка на всю страницу - Луна, машина с космонавтом едет к лаймовому солнцу, солнце всё ближе.
   Фильм (около 1100 кадров) листает прокрутка; промежуточные кадры шейдер достраивает по карте движения, поэтому на стоянке
   картинка не замирает, а едет дальше замедленно. Единица сценария q = кадр фильма. */
(function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const $ = id => document.getElementById(id), root = document.documentElement;

/* ---------- сценарий: у горизонтального и вертикального фильма свой счёт кадров ---------- */
const HOLD = 560;                                                        // запас прокрутки под контактами
const SC = {
  d: {
    n: 1138, st: [0, 192, 326, 494, 681, 849, 1017, 1137],               // станции
    // [кадр, пикселей прокрутки на кадр]: у станций дорога длиннее, картинка идёт медленнее, но никогда не стоит
    pace: [[0, 7], [40, 8], [122, 9], [165, 15], [226, 15], [250, 9], [292, 10], [312, 17], [350, 17], [368, 10], [416, 8], [445, 14], [515, 14], [540, 11], [585, 14], [622, 13], [650, 13], [725, 13], [750, 9], [796, 11], [812, 17], [856, 16], [876, 8], [955, 8], [972, 13], [1036, 12], [1060, 8], [1137, 7]],
    text: { intro: [-9, 24], lead: [-9, 40], k1: [156, 238], k2: [306, 357], k3: [440, 494], k4: [646, 738], k5: [808, 862], lift: [964, 1062] },
    go: { grafik: 196, foto: 330, web: 468, projekte: 502, social: 688, rund: 838, kontakt: 1137 },
    // где картинка прижимается вплотную к краям, чтобы проезд сквозь буквы, объектив, экраны и кольцо не обрезало небом
    close: [[60, 98, 135, 170], [362, 392, 440, 468], [494, 516, 618, 648], [862, 888, 9e3, 9e4]],
    flash: 402, end: 1104, alley: [492, 627], lime: 1102, tint: [1080, 1134], rail: [118, 962], marks: [150, 285, 430, 500, 640, 800], tacho: [936, 964]
  },
  m: {
    n: 1132, st: [0, 192, 333, 481, 680, 843, 1011, 1131],
    pace: [[0, 9], [40, 10], [122, 10], [152, 18], [236, 18], [262, 10], [300, 13], [312, 20], [380, 18], [396, 10], [424, 11], [434, 18], [512, 17], [530, 14], [575, 15], [620, 15], [664, 13], [676, 19], [734, 18], [752, 11], [796, 14], [806, 20], [866, 17], [886, 10], [938, 10], [954, 16], [1040, 14], [1062, 10], [1131, 9]],
    text: { intro: [-9, 24], lead: [-9, 40], k1: [150, 240], k2: [304, 382], k3: [430, 484], k4: [670, 738], k5: [800, 868], lift: [950, 1060] },
    go: { grafik: 200, foto: 345, web: 462, projekte: 494, social: 700, rund: 836, kontakt: 1131 },
    close: [[70, 100, 140, 166], [384, 404, 436, 462], [484, 503, 662, 690], [868, 894, 9e3, 9e4]],
    flash: 412, end: 1096, alley: [484, 667], lime: 1121, tint: [1080, 1128], rail: [0, 0], marks: [], tacho: [0, 0]
  }
};
let C = SC.d, N = C.n, S = null, LEN = 1;
function scene(tall) { // кадр -> пиксели прокрутки
  C = tall ? SC.m : SC.d; N = C.n; S = new Float32Array(N);
  for (let i = 1, k = 0; i < N; i++) { while (k < C.pace.length - 2 && i > C.pace[k + 1][0]) k++; const [a, u] = C.pace[k], [b, v] = C.pace[k + 1]; S[i] = S[i - 1] + lerp(u, v, clamp((i - .5 - a) / (b - a))); }
  LEN = S[N - 1] + HOLD;
}
const cross = (q, A, B) => { let k = 0; while (k < 6 && q >= A.st[k + 1]) k++; return lerp(B.st[k], B.st[k + 1], clamp((q - A.st[k]) / (A.st[k + 1] - A.st[k]))); }; // то же место в другом наборе
const toQ = s => { let a = 0, b = N - 1; if (s >= S[b]) return b; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } return a + clamp((s - S[a]) / (S[b] - S[a])); };
const toS = q => { const i = Math.floor(clamp(q, 0, N - 1)); return i >= N - 1 ? S[N - 1] + HOLD * .5 : lerp(S[i], S[i + 1], q - i); };

const grab = async u => { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; } catch (e) { if (k > 2) throw e; await new Promise(ok => setTimeout(ok, 250 << k)); } } };
const section = $('cine'), stage = $('stage'), cv = $('gl'), first = $('first');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = Math.min(screen.width, screen.height) < 820 || innerWidth < 821;
const SIZE = { d: [1920, 1080], s: [1280, 720], m: [864, 1536] };
const G = { W: 0, H: 0, d: 1, k: 1, tall: false, key: '', touch: matchMedia('(pointer: coarse)').matches };

/* ---------- где лежит кадр ---------- */
const R = { x: 0, y: 0, w: 1, h: 1, sky: 0 };
const px = u => R.x + u * R.w, py = v => R.y + v * R.h;
function close(q) { let c = 0; for (const [a, b, d, e] of C.close) c = Math.max(c, ss(a, b, q) * (1 - ss(d, e, q))); return c; }
/* Кадр шире экрана - обрезается по высоте. Экран выше кадра (телефон, планшет) - кадр стоит на нижнем крае целиком, а сверху
   продолжается чёрное небо: ничего не отрезано по бокам, и тексту просторно. */
function fit(q, ox, oy) {
  const { W, H } = G, [fw, fh] = SIZE[G.key], A = fw / fh, over = G.tall ? 1 : 1.022, cover = Math.max(W, H * A) * over;
  const rest = W / H >= A ? cover : (G.tall ? W : Math.max(W, H * .78 * A)) * over, w = lerp(rest, cover, close(q)), h = w / A;
  R.w = w; R.h = h; R.x = (W - w) / 2 + ox; R.y = (h <= H ? H - h : (H - h) * (G.tall ? .5 : .34)) + oy; R.sky = R.y > 1 ? 1 : 0;
}

/* ---------- WebGL ---------- */
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const VS = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB, uS, uV0, uV1, uV2, uV3;
uniform vec4 uRect, uC0, uC1, uC2, uC3, uO; uniform vec3 uStrip; uniform vec2 uRes, uTx; uniform mat3 uH0, uH1, uH2, uH3;
uniform float uD, uT, uMix, uSk, uShp, uBl, uSky, uSeed, uEnd, uBorn, uLime;
out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 film(sampler2D t, vec2 q){ return texture(t, vec2(q.x, clamp(q.y, 0., .9985) * uStrip.x)).rgb; }
// карта движения лежит под картинкой: слева dx, справа dy; корень хранит малые сдвиги точнее
vec2 flow(vec2 q){
  vec2 p = vec2(clamp(q.x, .003, .997) * .5, uStrip.x + (clamp(q.y, 0., 1.) * .97 + .015) * uStrip.y);
  vec2 e = (vec2(texture(uA, p).g, texture(uA, p + vec2(.5, 0.)).g) * 255. - 128.) / 110.;
  e = sign(e) * max(abs(e) - .025, 0.) * 1.026; return sign(e) * e * e * uStrip.z;
}
vec3 pic(vec2 q){
  if (uMix < .002) return film(uA, q);
  vec2 f = flow(q); f = flow(q - f * uMix);
  return mix(film(uA, q - f * uMix), film(uB, q + f * (1. - uMix)), uMix);
}
vec3 screen(vec3 c, vec3 raw, vec2 q, mat3 H, sampler2D t, vec4 k, float a){
  if (a < .004) return c;
  vec3 h = H * vec3(q, 1.); vec2 s = h.xy / h.z; if (h.z <= 0. || s.x < -.02 || s.x > 1.02 || s.y < -.02 || s.y > 1.02) return c;
  float m = smoothstep(.42, .78, min(raw.r, min(raw.g, raw.b))) * a;
  return mix(c, texture(t, clamp(s, .002, .998) * k.zw + k.xy).rgb * 1.04, m);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uD - gl_FragCoord.y) / uD, q = (p - uRect.xy) / uRect.zw, z = clamp(q, 0., 1.);
  vec3 raw = pic(z), c = raw;
  if (uBl > .01) { // быстрая прокрутка: края тянутся от центра, как на скорости
    vec2 d = (z - vec2(.5, .47)); float r = smoothstep(.08, .62, length(d * vec2(1., .75))) * uBl * .11; c *= .2;
    for (int i = 1; i < 5; i++) c += film(uA, z - d * r * float(i) * .25) * .2;
  } else if (uShp > .01) {
    vec3 n = pic(z + vec2(uTx.x, 0.)) + pic(z - vec2(uTx.x, 0.)) + pic(z + vec2(0., uTx.y)) + pic(z - vec2(0., uTx.y));
    c = clamp(c + (c - n * .25) * uShp, 0., 1.);
  }
  if (uSk > .001) { c = mix(c, texture(uS, z).rgb, uSk); }
  c = screen(c, raw, q, uH0, uV0, uC0, uO.x); c = screen(c, raw, q, uH1, uV1, uC1, uO.y); c = screen(c, raw, q, uH2, uV2, uC2, uO.z); c = screen(c, raw, q, uH3, uV3, uC3, uO.w);
  if (uSky > .5) c *= smoothstep(0., .07, q.y);
  vec3 L = vec3(.8431, .9765, .0314);
  if (uLime > .001) c = mix(c, L, uLime * smoothstep(.5, .16, distance(c, L)));   // к концу лайм кадра становится точным лаймом страницы
  c = mix(c, L, uEnd);
  c *= uBorn * (1. - .55 * (1. - uBorn) * length(q - .5));
  c += (hash(p + uSeed) - .5) * .016 * (1. - uLime);
  o = vec4(c, 1.);
}`;
let SP = null, blank = null;
function prog(v, f) {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
  gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const m = gl.getActiveUniform(p, i).name; u[m] = gl.getUniformLocation(p, m); }
  return { p, u };
}
function tex(src, t) {
  t = t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
if (gl) {
  SP = prog(VS, FS); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = 2; blank = tex(c); gl.useProgram(SP.p); ['uA', 'uB', 'uS', 'uV0', 'uV1', 'uV2', 'uV3'].forEach((n, i) => gl.uniform1i(SP.u[n], i));
}

/* ---------- экраны с проектами ---------- */
const sunNow = { x: 0, y: 0, r: 0 };
function sunAt(q) { // центр и радиус солнца в пикселях экрана; после последнего замера оно закрывает всё
  const T = SCREENS.sun && SCREENS.sun[G.tall ? 'm' : 'd']; sunNow.r = 0; if (!T || q < T[0][0]) return; const L = T[T.length - 1]; if (q > L[0]) { sunNow.r = 1e5; return; }
  let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m][0] <= q) a = m; else b = m; } const u = T[a], v = T[b], t = clamp((q - u[0]) / (v[0] - u[0]));
  sunNow.x = px(lerp(u[1], v[1], t)); sunNow.y = py(lerp(u[2], v[2], t)); sunNow.r = lerp(u[3], v[3], t) * R.w;
}
const inSun = (x, y) => Math.hypot(x - sunNow.x, y - sunNow.y) < sunNow.r;
let SCREENS = {};                                                        // углы экранов в каждом кадре, снятые с фильма (tools/screens.py)
const VID = ['innova', 'allerhand', 'befamed'].map(n => {
  const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.className = 'src'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;z-index:0;pointer-events:none'; stage.append(v);
  const o = { v, t: null, w: 4, h: 3, fresh: false, on: false, load() { if (!v.src) { v.src = 'assets/video/case-' + n + '.mp4'; v.preload = 'auto'; } } };
  if (gl) { const im = new Image(); im.onload = () => { if (!o.t) { o.t = tex(im); o.w = im.naturalWidth; o.h = im.naturalHeight; tick(); } }; im.src = 'assets/video/case-' + n + '.jpg'; }
  if (v.requestVideoFrameCallback) { const cb = () => { o.fresh = true; if (o.on) tick(); v.requestVideoFrameCallback(cb); }; v.requestVideoFrameCallback(cb); } else v.addEventListener('timeupdate', () => { o.fresh = true; });
  return o;
});
// последний экран аллеи свободен: он приглашает
const OWN = { t: null, w: 960, h: 720, load() {} };
function ownScreen() {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 960; c.height = 720; x.fillStyle = '#D7F908'; x.fillRect(0, 0, 960, 720); x.fillStyle = '#13110F'; x.textAlign = 'center'; x.font = '800 100px Syne';
  x.fillText('IHR', 480, 345); x.fillText('PROJEKT?', 480, 455); OWN.t = tex(c, OWN.t);
}
function inv(q) { // выпуклый четырёхугольник -> единичный квадрат (матрица по столбцам)
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q, a1 = x1 - x2, a2 = x3 - x2, b1 = y1 - y2, b2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = a1 * b2 - a2 * b1;
  const g = (sx * b2 - a2 * sy) / D, h = (a1 * sy - sx * b1) / D, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  const m = [e - f * h, f * g - d, d * h - e * g, c * h - b, a - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d], k = 4 / (m[2] * (x0 + x1 + x2 + x3) + m[5] * (y0 + y1 + y2 + y3) + 4 * m[8]); return m.map(v => v * k);
}
const quad = new Array(8).fill(0), caps = [...document.querySelectorAll('.pc')];
function screens(q, live) {
  const list = SCREENS[G.key === 's' ? 'd' : G.key] || [], used = [], seenCap = [0, 0, 0]; let n = 0; low = 0;
  for (const s of list) {
    const k = q - s.f, m = s.q.length / 8; if (k < 0 || k >= m) continue;
    const i = Math.min(m - 1, Math.floor(k)), j = Math.min(m - 1, i + 1), t = k - i; for (let z = 0; z < 8; z++) quad[z] = lerp(s.q[i * 8 + z], s.q[j * 8 + z], t);
    const src = s.p < 3 ? VID[s.p] : OWN, near = ss(0, 14, k), wide = Math.min(1, quad[2]) - Math.max(0, quad[0]);
    if (s.p < 3) { used.push(s.p); src.load(); label(s.p, wide, near); seenCap[s.p] = 1; }
    if (live && n < 4 && src.t) {
      if (src.fresh && src.v.readyState > 1) { gl.activeTexture(gl.TEXTURE3 + n); tex(src.v, src.t); src.w = src.v.videoWidth; src.h = src.v.videoHeight; src.fresh = false; }
      const A = s.a, V = src.w / src.h, sx = V > A ? A / V : 1, sy = V > A ? 1 : V / A; gl.activeTexture(gl.TEXTURE3 + n); gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniformMatrix3fv(SP.u['uH' + n], false, inv(quad)); gl.uniform4f(SP.u['uC' + n], (1 - sx) / 2, (1 - sy) * .3, sx, sy); O[n] = near; n++;
    }
  }
  VID.forEach((o, i) => { const p = used.includes(i) && !reduce && live; if (o.on !== p) { o.on = p; if (p) o.v.play().catch(() => { o.on = false; }); else o.v.pause(); } if (!seenCap[i]) op(caps[i], 0); });
  for (let i = n; i < 4; i++) O[i] = 0;
}
const O = [0, 0, 0, 0];
let low = 0;
function label(i, wide, near) {
  let a;
  const el = caps[i], { W, H } = G; if (!el._w || el._W !== W) { el._w = el.offsetWidth; el._h = el.offsetHeight; el._W = W; }
  if (G.tall) { op(el, near * ss(.46, .54, wide) * ss(.05, .12, quad[5]) * (G.low && E.k3._on ? 0 : 1)); tr(el, 'none'); return; }
  const left = quad[0] < .5, x = left ? Math.max(26, px(quad[6])) : clamp(px(quad[6]), px(.6), W - el._w - 60), y = clamp(py(left ? Math.max(quad[7], quad[5]) : Math.max(quad[5], quad[7])) + 14, 0, H - el._h - 22);
  a = near * ss(.10, .15, wide) * ss(.05, .13, wide) * (left ? ss(-10, 50, px(.412) - x - el._w) : 1); op(el, a); tr(el, 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)');
  if (!left) low = Math.max(low, a * ss(H * .74, H * .82, y + el._h));  // у правого экрана подпись опускается к спидометру - он уступает место
}

/* ---------- фильм и кадры станций ---------- */
let film = null, filmKey = '', filmOn = false, shown = null, INDEX = null;
const stills = {}, loading = new Set(), rest = {};
const stillName = k => (G.tall ? 'p' : 'k') + k;
function still(k) {
  const n = stillName(k); if (stills[n]) return stills[n].p; const o = stills[n] = { t: null };
  o.p = grab('assets/still/' + n + '.webp').then(r => r.blob()).then(b => createImageBitmap(b)).then(im => { o.t = tex(im); im.close(); tick(); }).catch(() => { delete stills[n]; }); return o.p;
}
const stillT = k => { const s = stills[stillName(k)]; return s && s.t; };
function feed() { // отрезки грузятся по два, ближайшие к месту чтения - первыми
  if (!filmOn) return; const f = film, cur = f.gopOf[clamp(Math.round(q), 0, f.total - 1)].si;
  while (loading.size < 2) {
    let best = -1, bd = 99; for (let i = 0; i < f.count; i++) if (!f.loaded(i) && !loading.has(i) && !(rest[i] > performance.now())) { const d = i >= cur ? i - cur : (cur - i) * 1.6 + .5; if (d < bd) { bd = d; best = i; } }
    if (best < 0) return; const n = best, key = filmKey; loading.add(n); f.load(n, 'assets/film/s' + (n + 1) + (key === 'd' ? '' : '-' + key) + '.mp4').then(ok => { if (f !== film) return; loading.delete(n); if (!ok) rest[n] = performance.now() + 20000; tick(); feed(); });
  }
}
async function openFilm() {
  if (!gl || reduce || !INDEX || filmKey === G.key) return; const key = filmKey = G.key, set = INDEX[key]; if (film) { film.close(); film = null; } filmOn = false; shown = null; loading.clear(); for (const k in rest) delete rest[k];
  const f = window.makeFilm(gl, set, { pool: key === 'd' ? 30 : 24, onframe: tick, onfail: () => { filmOn = false; shown = null; tick(); } });
  if (await f.start() && filmKey === key) { film = f; filmOn = true; feed(); tick(); } else f.close();
}
const P = { a: null, b: null, mix: 0, sk: 0, s: null, shp: 0, busy: false }; let hold = 0; // hold: снимок станции плавно уступает фильму
function pick(v, dt) {
  const o = P; o.a = o.b = o.s = null; o.mix = o.sk = o.shp = 0; o.busy = false; let slot = null; const av = Math.abs(v);
  if (filmOn) {
    const i = Math.min(N - 2, Math.floor(q)), fr = q - i, dir = v < -.5 ? -1 : 1, n = Math.round(q);
    film.need(n, dir > 0 ? [i, i + 1, i + 7, i + 13, i - 6] : [i, i + 1, i - 6, i - 12, i + 7], av > 130);
    const a = film.get(i, 0), b = film.get(i + 1, 0);
    if (a && b && av < 90) { slot = a; o.b = b.t; o.mix = fr; } else slot = film.get(n, av > 130 ? 9 : 5);
  }
  if (slot) {
    if (!shown && G.sk) hold = 1; shown = slot; o.a = slot.t; o.shp = G.key === 'd' ? .5 : .35;
    if (hold > 0 && G.sk) { hold = av > 40 ? 0 : Math.max(0, hold - dt / 420); o.s = G.sk; o.sk = hold * hold * (3 - 2 * hold); o.busy = hold > 0; } else hold = 0;
  }
  else if (shown && shown.f >= 0 && Math.abs(shown.f - q) < 30) { o.a = shown.t; o.busy = true; }
  else { // фильма ещё нет: плавная смена кадров станций
    let k = 0; while (k < 6 && q > C.st[k + 1]) k++; const t = ss(.3, .7, (q - C.st[k]) / (C.st[k + 1] - C.st[k])); still(k); if (t > 0) still(k + 1);
    const a = stillT(k) || stillT(k + 1) || stillT(0), b = stillT(k + 1) || a; o.a = blank; o.s = t < .5 ? a : b; o.sk = o.s ? 1 : 0; G.sk = o.s; shown = null;
  }
  return o;
}

/* ---------- элементы поверх ---------- */
const E = {}; ['intro', 'lead', 'k1', 'k2', 'k3', 'k4', 'k5', 'lift', 'hint', 'flash', 'cut', 'rail', 'end', 'car', 'tacho', 'kmh', 'bar'].forEach(k => E[k] = $(k)); E.endtext = document.querySelector('.endtext');
const rails = [...E.rail.querySelectorAll('a')];
const on = (el, v) => { v = !!v; if (el._on !== v) { el._on = v; el.classList.toggle('on', v); } };
const op = (el, v) => { v = clamp(v); const t = v.toFixed(3); if (el._o !== t) { el._o = t; el.style.opacity = t; el.style.visibility = v > .003 ? 'visible' : 'hidden'; } };
const tr = (el, t) => { if (el._t !== t) { el._t = t; el.style.transform = t; } };
const CAR = { d: [.5010, .3023, .1140], m: [.5028, .4305, .2130] };       // вырез машины в последнем кадре: центр и ширина, доли кадра (stills.py)
function layout() {
  G.W = innerWidth; G.H = stage.clientHeight; G.tall = G.W / G.H < 1; G.k = G.tall ? .8 : 1; G.key = G.tall ? 'm' : lite ? 's' : 'd'; root.classList.toggle('tall', G.tall); G.low = G.tall && G.H - G.W * 16 / 9 < 90; root.classList.toggle('low', G.low); scene(G.tall);
  const { W, H } = G; G.d = Math.min(devicePixelRatio || 1, G.tall ? 2 : 1.75, Math.sqrt(5.6e6 / (W * H)));
  section.style.height = (CSS.supports('height', '100lvh') ? 'calc(100lvh + ' : 'calc(100vh + ') + LEN * G.k + 'px)';
  if (gl && !G.lost) { cv.width = Math.round(W * G.d); cv.height = Math.round(H * G.d); gl.viewport(0, 0, cv.width, cv.height); }
  fit(0, 0, 0); Object.assign(first.style, { left: R.x + 'px', top: R.y + 'px', bottom: 'auto', width: R.w + 'px', height: R.h + 'px', maxWidth: 'none' });
  fit(N - 1, 0, 0); const c = CAR[G.tall ? 'm' : 'd'], w = c[2] * R.w; E.car.src = 'assets/still/car' + (G.tall ? '-m' : '') + '.webp'; E.car.style.width = w.toFixed(1) + 'px'; E.car.style.transform = 'translate(' + (px(c[0]) - w / 2).toFixed(1) + 'px,calc(' + py(c[1]).toFixed(1) + 'px - 50%))';
  caps.forEach(el => { el._W = 0; }); places(); openFilm();
}
const INK = [...document.querySelectorAll('.site-logo,.site-nav a,.header-cta,.burger')], lifts = E.lift.children;
function places() { // шапка: у каждого элемента своя точка, по ней видно, на небе он или уже на солнце
  INK.forEach(el => { const b = el.getBoundingClientRect(); el._x = b.left + b.width / 2; el._y = b.top + b.height / 2; el._on2 = null; });
  root.classList.remove('mid'); if (!SCREENS.sun) return; const b = lifts[0].getBoundingClientRect(), at = G.tall ? 1000 : 1005; fit(at, 0, 0); sunAt(at); // надпись не помещается рядом с солнцем - встаёт на него
  G.mid = G.tall ? inSun(W2(), lifts[1].getBoundingClientRect().bottom + 6) : inSun(b.right + 12, b.top + b.height / 2); root.classList.toggle('mid', G.mid); const c = lifts[0].getBoundingClientRect(), e = lifts[1].getBoundingClientRect(); G.lx = G.mid ? c.left - 8 : c.right + 10; G.rx = e.right + 8; G.ly = c.top + c.height / 2; G.by = e.bottom + 4;
}
const W2 = () => G.W / 2;
function flash() { if (!reduce) E.flash.animate([{ opacity: 0 }, { opacity: .92, offset: .12 }, { opacity: .42, offset: .34 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }); }

/* ---------- кадр ---------- */
let target = 0, smooth = 0, base = 0, prevB = 0, q = 0, drift = 0, vel = 0, kmh = 0, end = 0, raf = 0, last = 0, t0 = 0, ready = false, seen = true, mx = 0, my = 0, tmx = 0, tmy = 0;
function render(now, dt) {
  const live = gl && !G.lost, sp = clamp((Math.abs(vel) - 45) / 170), sh = sp * 3.2, a = 1 - ss(C.st[6] - 50, C.st[6], q); let busy = false;
  const ox = G.tall ? 0 : -mx * 22 * a + Math.sin(now * .071) * sh, oy = (G.tall ? 0 : -my * 12 * a) + Math.sin(now * .093 + 1) * sh; fit(q, ox, oy);
  if (live) {
    const u = SP.u; gl.useProgram(SP.p); const p = pick(vel, dt); busy = p.busy; screens(q, true);
    [p.a || blank, p.b || p.a || blank, p.s || blank].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    const [fw, fh] = SIZE[G.key], hs = INDEX && INDEX[G.key] ? INDEX[G.key].hs : 0;
    gl.uniform4f(u.uRect, R.x, R.y, R.w, R.h); gl.uniform2f(u.uRes, G.W, G.H); gl.uniform1f(u.uD, G.d); gl.uniform2f(u.uTx, 1 / fw, 1 / fh); gl.uniform3f(u.uStrip, fh / (fh + hs), hs / (fh + hs), .12);
    gl.uniform1f(u.uMix, p.mix); gl.uniform1f(u.uSk, p.sk); gl.uniform1f(u.uShp, p.shp); gl.uniform1f(u.uBl, p.sk ? 0 : sp); gl.uniform1f(u.uSky, R.sky); gl.uniform1f(u.uSeed, reduce ? 0 : now % 97); gl.uniform4f(u.uO, O[0], O[1], O[2], O[3]);
    const born = reduce ? 1 : ss(0, 1100, now - t0), fin = base >= N - 1.5 ? 1 : 0; end += (fin - end) * (1 - Math.exp(-dt / 90)); if (Math.abs(fin - end) < .01) end = fin; else busy = true; if (born < 1) busy = true;
    gl.uniform1f(u.uBorn, born); gl.uniform1f(u.uLime, ss(C.tint[0], C.tint[1], q)); gl.uniform1f(u.uEnd, end); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } else { screens(q, false); let k = 0; while (k < 7 && q > (C.st[k] + C.st[k + 1]) / 2) k++; if (G.st !== k + '' + G.tall) { G.st = k + '' + G.tall; first.src = 'assets/still/' + stillName(k) + '.webp'; if (first.previousElementSibling) first.previousElementSibling.remove(); } fit(q, 0, 0); Object.assign(first.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px' }); }
  sunAt(q); for (const id in C.text) on(E[id], base > C.text[id][0] && base < C.text[id][1] && !(id === 'lift' && !(G.tall && G.mid) && (G.mid ? !(inSun(G.lx, G.ly) && inSun(G.rx, G.ly)) : inSun(G.tall ? G.W / 2 : G.lx, G.tall ? G.by : G.ly))));
  on(E.endtext, base > C.end); E.end.classList.toggle('still', base >= N - 1.5); E.end.style.visibility = base > C.end ? 'visible' : 'hidden'; root.classList.toggle('alley', q > C.alley[0] && q < C.alley[1]); root.classList.toggle('lime', q > C.lime);
  for (const el of INK) { const v = sunNow.r > 0 && inSun(el._x, el._y); if (el._on2 !== v) { el._on2 = v; el.classList.toggle('ink', v); } }
  if (prevB < C.flash && base >= C.flash && base - prevB < 60) flash();
  op(E.hint, 1 - ss(2, 14, base)); on(E.rail, base > C.rail[0] && base < C.rail[1]); let st = -1; while (st < 5 && base >= C.marks[st + 1]) st++; rails.forEach((r, i) => on(r, i === st));
  if (!G.tall) { // спидометр: крейсерский ход плюс скорость прокрутки
    const want = 58 + Math.min(242, Math.abs(vel) * 1.5); kmh += (want - kmh) * (1 - Math.exp(-dt / 160)); const n = Math.round(kmh); if (E.kmh._n !== n) { E.kmh._n = n; E.kmh.textContent = n; E.bar.style.backgroundSize = (n / 3).toFixed(1) + '% 100%'; } if (Math.abs(want - kmh) > 1) busy = true; op(E.tacho, (1 - ss(C.tacho[0], C.tacho[1], base)) * (1 - low));
  }
  prevB = base; return busy;
}
const dist = () => clamp(-section.getBoundingClientRect().top, 0, section.offsetHeight - stage.clientHeight) / G.k;
// пока на экране текст, картинка сама не уезжает дальше его конца: иначе она наедет на то, что человек читает
const calm = b => { let m = 1e9; for (const id in C.text) if (id !== 'lead' && b > C.text[id][0] && b < C.text[id][1]) m = Math.min(m, C.text[id][1] + 3); return m; };
const DRIFT = 30;                                                        // сколько кадров картинка проезжает сама, пока человек стоит
function step(now) {
  raf = 0; if (!ready || !seen || document.hidden) return; const dt = Math.min(60, Math.max(1, now - last)); last = now;
  target = dist(); smooth = reduce ? target : smooth + (target - smooth) * (1 - Math.exp(-dt * (G.touch ? .017 : .0105))); if (Math.abs(target - smooth) < .3) smooth = target;
  const b = toQ(smooth), dq = b - base; base = b;
  if (dq > 0) drift = Math.max(0, drift - dq * .55); else if (dq < 0) drift = Math.max(0, drift + dq * .8);
  const room = Math.min(DRIFT, Math.max(0, C.lime - 30 - base), Math.max(0, calm(base) - base)); if (!reduce && filmOn && drift < room) drift = Math.min(room, drift + .0026 * dt * Math.max(.12, 1 - drift / DRIFT) * (1 - Math.min(1, Math.abs(dq) * 2)));
  if (drift > room) drift = Math.max(room, drift - .02 * dt);
  const nq = clamp(base + drift, 0, N - 1); vel = lerp(vel, (nq - q) / dt * 1000, 1 - Math.exp(-dt / 60)); q = nq;
  mx += (tmx - mx) * (1 - Math.exp(-dt / 190)); my += (tmy - my) * (1 - Math.exp(-dt / 190));
  if (Math.floor(now / 400) !== step.n) { step.n = Math.floor(now / 400); feed(); }
  const busy = render(now, dt); if (busy || smooth !== target || (drift < room - .05 && !reduce && filmOn) || Math.abs(vel) > .5 || Math.abs(mx - tmx) + Math.abs(my - tmy) > .002) tick();
}
function tick() { if (!raf) raf = requestAnimationFrame(step); }

addEventListener('scroll', tick, { passive: true });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== G.W || stage.clientHeight !== G.H) { const at = base, was = C; layout(); if (!stills[stillName(0)]) still(0); jump(was === C ? at : cross(at, was, C)); } tick(); }, 90); });
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || reduce) return; tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; tick(); }, { passive: true });
const hush = () => VID.forEach(o => { o.on = false; o.v.pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else { last = performance.now(); tick(); } });
addEventListener('pageshow', e => { if (e.persisted) { last = performance.now(); smooth = dist(); base = prevB = q = toQ(smooth); drift = 0; tick(); } });
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { last = performance.now(); tick(); } else hush(); }).observe(stage);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-q],[data-go]'); if (!a) { if (e.target.closest('.drawer a')) menu(false); return; }
  e.preventDefault(); menu(false); go(a.dataset.go ? C.go[a.dataset.go] : +a.dataset.q); const h = document.querySelector(a.getAttribute('href')); if (h && h.tabIndex === -1) setTimeout(() => h.focus({ preventScroll: true }), 520);
});
const burger = $('burger'), menu = v => { root.classList.toggle('menu', v); burger.setAttribute('aria-expanded', v); }; burger.addEventListener('click', () => menu(!root.classList.contains('menu')));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); burger.focus(); } });
function jump(f) { const s = toS(f); scrollTo({ top: section.offsetTop + s * G.k, behavior: 'instant' }); target = smooth = s; base = prevB = q = clamp(f, 0, N - 1); drift = vel = 0; end = base >= N - 1.5 ? 1 : 0; feed(); tick(); }
function go(f) {
  if (Math.abs(f - base) < 60) { scrollTo({ top: section.offsetTop + toS(f) * G.k, behavior: reduce ? 'auto' : 'smooth' }); return; }
  E.cut.style.background = f > C.lime ? '#D7F908' : '#000'; E.cut.style.opacity = '1';
  setTimeout(async () => { jump(f); const t = performance.now(); while (filmOn && !film.get(Math.round(q), 3) && performance.now() - t < 1600) await new Promise(r => setTimeout(r, 40)); tick(); setTimeout(() => { E.cut.style.opacity = '0'; }, 70); }, 200);
}
// телефон может отобрать WebGL у вкладки в фоне: показываем кадры станций картинками, вернулся - перезагружаем на том же месте
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; filmOn = false; root.classList.remove('live'); tick(); });
cv.addEventListener('webglcontextrestored', () => location.reload());
window.V22 = { jump, go, toS, ready: false, get len() { return LEN * G.k; }, get n() { return N; }, set film(v) { filmOn = v; }, hold(v) { drift = v; }, get q() { return q; }, get info() { return { film: filmOn, key: filmKey, decoded: film && film.st.decoded, upMs: film && +(film.st.up / Math.max(1, film.st.decoded)).toFixed(2), mb: film && +(film.st.bytes / 1e6).toFixed(1), shown: shown && shown.f, q: +q.toFixed(2), base: +base.toFixed(2), drift: +drift.toFixed(2), d: G.d, tall: G.tall, rect: [R.x, R.y, R.w, R.h].map(Math.round) }; } };

/* ---------- старт ---------- */
(async function () {
  layout(); if (!gl) { ready = true; V22.ready = true; tick(); SCREENS = await grab('assets/film/screens.json').then(r => r.json()).catch(() => ({})); places(); tick(); return; }
  await Promise.all([still(0), document.fonts.load('800 100px Syne', 'IHR PROJEKT?').catch(() => {}).then(ownScreen)]);
  ready = true; last = t0 = performance.now(); smooth = target = dist(); base = prevB = q = toQ(smooth); render(last, 16); root.classList.add('live'); V22.ready = true; tick();
  const [ix, sc] = await Promise.all([grab('assets/film/index.json').then(r => r.json()), grab('assets/film/screens.json').then(r => r.json()).catch(() => ({}))]); INDEX = ix; SCREENS = sc; places(); openFilm(); tick();
  const at = new URLSearchParams(location.search).get('q'); if (at) setTimeout(jump, 200, +at); // ссылка сразу на место: ?q=838
  // ролики прогреваются по одному, пока страница стоит: первый запуск видео стоит 100 мс и не должен попасть в прокрутку
  (function warm(i) { const o = VID[i]; if (!o || reduce) return; if (smooth !== target || loading.size) return setTimeout(warm, 500, i); o.load(); o.v.play().then(() => setTimeout(() => { if (!o.on) o.v.pause(); warm(i + 1); }, 160)).catch(() => warm(i + 1)); })(0);
})().catch(e => { console.error(e); });
})();
