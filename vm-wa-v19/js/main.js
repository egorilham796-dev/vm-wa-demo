/* V19 «Die Idee fährt los»: эскиз -> модель -> машина -> экран -> дорога -> город -> мастерская.
   Вся страница - один непрерывный фильм (1033 кадра), который листает прокрутка; поверх - слово, частицы, тексты и карточки,
   привязанные к точкам кадра. Единица шкалы s = 1 px прокрутки на компьютере (на узком экране шкала сжата в G.k раз). */
(function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const soft = t => lerp(t, t * t * (3 - 2 * t), .7);
const $ = id => document.getElementById(id), root = document.documentElement;
const A = 16 / 9, LEN = 17000, OP = 4400, OPX = 3300, LS = 8600, LE = 11500, LOOP = 144, L0 = 625;
// [s, кадр фильма, станция]; между одинаковыми кадрами фильм стоит
const TL = [[0, 0, 0], [70, 0, 0], [1600, 120, 1], [2500, 120, 1], [3400, 240, 2], [3520, 240, 2], [4400, 360, 3], [5500, 360, 3], [6700, 504, 4], [7700, 504, 4], [LS, 624, 5], [LE, 768, 5], [12500, 912, 7], [14600, 912, 7], [15600, 1032, 8], [LEN, 1032, 8]];
// начало сжато: первые OP единиц шкалы проходят за OPX пикселей - камера трогается сразу, машина появляется раньше
const toS = p => p < OPX ? p * OP / OPX : p + OP - OPX, toP = s => s < OP ? s * OPX / OP : s - OP + OPX;
// положение монитора в кадрах 0-40 первого отрезка [масштаб, сдвиг u, сдвиг v]: слово остаётся стоять за ним, пока камера уже едет
const TRK = [[1,0,0],[1.0022,-0.0002,-0.00069],[1.0037,-0.0002,-0.00139],[1.0052,-0.0002,-0.00278],[1.009,-0.00059,-0.00347],[1.0105,-0.00059,-0.00486],[1.0135,-0.00059,-0.00625],[1.0165,-0.00098,-0.00764],[1.0195,-0.00098,-0.00972],[1.021,-0.00098,-0.01111],[1.0255,-0.00137,-0.0125],[1.027,-0.00137,-0.01458],[1.03,-0.00137,-0.01667],[1.0345,-0.00176,-0.01944],[1.039,-0.00215,-0.02222],[1.045,-0.00254,-0.02292],[1.0495,-0.00293,-0.02639],[1.0555,-0.00332,-0.02847],[1.063,-0.00371,-0.03194],[1.0675,-0.0041,-0.03542],[1.0735,-0.00488,-0.04375],[1.081,-0.00527,-0.04444],[1.087,-0.00566,-0.04861],[1.0945,-0.00605,-0.05278],[1.1005,-0.00645,-0.05694],[1.108,-0.00723,-0.06181],[1.114,-0.00762,-0.06667],[1.1215,-0.00801,-0.07014],[1.1275,-0.0084,-0.07431],[1.135,-0.00879,-0.07847],[1.141,-0.00957,-0.08542],[1.1485,-0.00996,-0.09028],[1.1575,-0.01074,-0.10139],[1.162,-0.01074,-0.10694],[1.1695,-0.01152,-0.11181],[1.177,-0.0123,-0.11389],[1.183,-0.0127,-0.11667],[1.1905,-0.01348,-0.12153],[1.198,-0.01387,-0.125],[1.204,-0.01426,-0.12847],[1.21,-0.01504,-0.13264]];
const STILL_S = { 0: 0, 1: 2050, 2: 3460, 3: 4950, 4: 7200, 5: 10000, 7: 13500, 8: 16300 };
// обрыв связи на одном файле не должен останавливать страницу: четыре попытки с паузой
const grab = async u => { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; } catch (e) { if (k > 2) throw e; await new Promise(ok => setTimeout(ok, 250 << k)); } } };
const section = $('cine'), stage = $('stage'), cv = $('gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const G = { W: 0, H: 0, d: 1, k: 1, tall: false, touch: matchMedia('(pointer: coarse)').matches };
const lite = Math.min(screen.width, screen.height) < 820 || innerWidth < 821;

/* ---------- раскладка: где лежит кадр фильма на каждой станции ---------- */
const DX = { 1: .12, 2: .12, 3: .13, 7: .12 };                          // компьютер: сдвиг кадра вправо, слева место тексту
const PT = { 0: [.67, .525, .38], 1: [.70, .50, .37], 2: [.68, .505, .37], 3: [.69, .565, .37], 4: [.86, .497, .37], 5: [0, .5, .5], 7: [0, .47, .5], 8: [.67, .525, .38] }; // узкий экран: видимая доля ширины, центр u, центр ленты по высоте
function rectAt(st) {
  const { W, H } = G;
  // на экранах 4:3 станции с машиной, монитором и городом ужимаются, чтобы правый край не ушёл за экран
  if (!G.tall) return { cx: W / 2 + (DX[st] || 0) * W, cy: H / 2, w: Math.max(W, DX[st] || st === 4 ? Math.min(H * A, W * 1.1) : H * A) * 1.03 };
  const [vis, cu, cy] = PT[st], cover = H * A * 1.01, w = vis ? Math.min(cover, W / vis) : cover;
  return { cx: W / 2 - (cu - .5) * w, cy: vis ? H * cy : H / 2, w };
}
function at(s) {
  let i = 0; while (i < TL.length - 2 && s > TL[i + 1][0]) i++;
  const a = TL[i], b = TL[i + 1], t = clamp((s - a[0]) / (b[0] - a[0])), e = soft(t);
  return { q: lerp(a[1], b[1], e), a: a[2], b: b[2], t: e, still: a[1] === b[1] ? a[2] : t === 0 ? a[2] : t === 1 ? b[2] : -1 };
}
const R = { x: 0, y: 0, w: 1, h: 1 };
const px = u => R.x + u * R.w, py = v => R.y + v * R.h;
function restRect(st) { const r = rectAt(st), h = r.w / A; return { x: r.cx - r.w / 2, y: r.cy - h / 2, w: r.w, h }; }

/* ---------- WebGL ---------- */
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const VS = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB, uS, uWord, uMask;
uniform vec4 uRect, uFade, uShade, uWR, uScr; uniform vec2 uRes, uTx; uniform vec3 uTk; uniform float uD, uMix, uSk, uShp, uRad, uDim, uWA, uWD, uSeed, uLime, uTw, uT;
out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 film(sampler2D t, vec2 q){
  vec3 c = texture(t, q).rgb; if (uShp < .01) return c;
  vec3 n = texture(t, q + vec2(uTx.x, 0.)).rgb + texture(t, q - vec2(uTx.x, 0.)).rgb + texture(t, q + vec2(0., uTx.y)).rgb + texture(t, q - vec2(0., uTx.y)).rgb;
  return clamp(c + (c - n * .25) * uShp, 0., 1.);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uD - gl_FragCoord.y) / uD;
  vec3 bg = vec3(19., 17., 15.) / 255.;
  vec2 a = p - uRect.xy, b = uRect.xy + uRect.zw - p, q = a / uRect.zw;
  vec2 hw = uRect.zw * .5, dd = abs(p - uRect.xy - hw) - hw + uRad;
  float sd = length(max(dd, 0.)) + min(max(dd.x, dd.y), 0.) - uRad, m = 1. - smoothstep(-.6, .6, sd);
  if (uFade.x > 0.) m *= smoothstep(0., 1., a.x / uFade.x);
  if (uFade.y > 0.) m *= smoothstep(0., 1., b.x / uFade.y);
  if (uFade.z > 0.) m *= smoothstep(0., 1., a.y / uFade.z);
  if (uFade.w > 0.) m *= smoothstep(0., 1., b.y / uFade.w);
  vec3 c = bg;
  if (m > .001) {
    q = clamp(q, 0., 1.);
    c = film(uA, q); if (uMix > .001) c = mix(c, film(uB, q), uMix);
    if (uSk > .001) c = mix(c, texture(uS, q).rgb, uSk);
    if (uLime > .001) { float gr = max(0., c.g - max(c.r, c.b)) * uLime * smoothstep(.11, .17, q.x); c.r += gr * .86; c.b -= gr * .42; }
    if (uTw > .001 && q.y < .36 && q.x > .24) { float lm = smoothstep(.42, .75, max(c.r, c.b)); c *= 1. + uTw * lm * (vn(q * vec2(46., 26.) + vec2(uT * .55, uT * .31)) - .5) * 1.1; }
    if (uWA > .001) {
      vec2 qm = (q - .5 - uTk.yz) / uTk.x + .5, qw = (q - .5 - uTk.yz * .8) / (1. + (uTk.x - 1.) * .8) + .5, w = (qw - uWR.xy) / uWR.zw; // слово дальше монитора, поэтому сдвигается меньше
      if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) {
        float n = vn(w * vec2(150., 17.)) * .62 + vn(w * vec2(26., 3.) + 9.) * .38, k = uWD * 1.24 - .12;
        float al = texture(uWord, w).a * smoothstep(k - .05, k + .05, n) * (1. - texture(uMask, qm).r) * uWA;
        c = mix(c, mix(vec3(.955), vec3(.843, .976, .031), (1. - smoothstep(k + .03, k + .16, n)) * step(.001, uWD)), al);
      }
    }
    if (uScr.w > .001) { float sx = (q.x - .121) / (.877 - .121); if (sx > 0. && sx < 1. && q.y > .096 && q.y < .677) c *= 1. - uScr.w * (1. - smoothstep(.12, .72, sx)); }
    c *= uDim;
    c *= 1. - uShade.x * (1. - smoothstep(0., uShade.y, p.x / uRes.x));
    c *= 1. - uShade.z * smoothstep(uShade.w, 1., p.y / uRes.y);
    c += (hash(p + uSeed) - .5) * .022;
    c = mix(bg, c, m);
  }
  o = vec4(c, 1.);
}`;
const VP = `#version 300 es
in vec2 aA, aB; in vec4 aR;
uniform vec4 uRect; uniform vec3 uTk; uniform vec2 uRes; uniform float uD, uM, uT, uSize, uAlpha, uLift, uArc;
out float vA;
void main(){
  float m = clamp((uM - aR.x * .42) / .58, 0., 1.), e = m * m * (3. - 2. * m), k = sin(3.14159 * m);
  vec2 p = uRect.xy + mix((aA - .5) * uTk.x + .5 + uTk.yz, aB, e) * uRect.zw;
  float g = aR.y * 6.2832 + uT * (.5 + aR.z);
  p += vec2(cos(g), sin(g * 1.3)) * k * (.2 + aR.w) * uRes.y * uArc;
  p.y -= k * uLift * uRes.y * (.3 + aR.z);
  vec2 n = p / uRes * 2. - 1.; gl_Position = vec4(n.x, -n.y, 0., 1.);
  gl_PointSize = uSize * uD * (.65 + aR.w * .8) * (1. + k * aR.z * 1.8);
  vA = uAlpha * (.62 + .38 * sin(uT * 2.6 + aR.y * 60.)) * (1. - k * .25);
}`;
const FP = `#version 300 es
precision mediump float;
in float vA; out vec4 o;
void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; float a = vA * (1. - smoothstep(.06, .5, r)); o = vec4(mix(vec3(.843, .976, .031), vec3(1.), (1. - smoothstep(0., .2, r)) * .45) * a, a); }`;
function prog(v, f) {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const m = gl.getActiveUniform(p, i).name; u[m] = gl.getUniformLocation(p, m); }
  return { p, u, a: n => gl.getAttribLocation(p, n) };
}
function tex(src, t) {
  t = t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
let SP, PP, quad, blank, wordT, maskT;
if (gl) {
  SP = prog(VS, FS); PP = prog(VP, FP); quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const c = document.createElement('canvas'); c.width = c.height = 2; blank = tex(c);
}

/* ---------- слово и частицы ---------- */
const WR = { x: 0, y: 0, w: .636, h: .1 }, N = lite ? 5200 : 9000, buf = {};
function buildWord() {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), fs = lite ? 200 : 340; x.font = '800 ' + fs + 'px Syne';
  const m = x.measureText('MOTIVATION'); c.width = Math.ceil(m.width) + 16; c.height = Math.ceil(m.actualBoundingBoxAscent) + 16;
  x.font = '800 ' + fs + 'px Syne'; x.fillStyle = '#fff'; x.fillText('MOTIVATION', 8, c.height - 8); wordT = tex(c, wordT);
  WR.h = WR.w * c.height / c.width * A; WR.x = .5245 - WR.w / 2; WR.y = .322 - WR.h;
  const d = x.getImageData(0, 0, c.width, c.height).data, pts = [];
  for (let j = 0; j < c.height; j += 3) for (let i = 0; i < c.width; i += 3) if (d[(j * c.width + i) * 4 + 3] > 140) { const u = WR.x + i / c.width * WR.w, v = WR.y + j / c.height * WR.h; if (!(u > .369 && u < .68 && v > .294)) pts.push(u, v); }
  const W = new Float32Array(N * 2), n = pts.length / 2; for (let i = 0; i < N; i++) { const k = Math.floor(rnd() * n); W[i * 2] = pts[k * 2]; W[i * 2 + 1] = pts[k * 2 + 1]; }
  put('W', W);
}
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function put(k, a) { buf[k] = buf[k] || gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); }
const RING = () => G.tall ? { u: .47, v: .575, a: .1, b: .075 } : { u: .555, v: .60, a: .3, b: .185 };
function buildRing() {
  const r = RING(), P = new Float32Array(N * 2), T = new Float32Array(N * 2);
  const r7 = restRect(7); r.a = G.tall ? Math.min(.3, G.W * .43 / r7.w) : Math.min(r.a, (G.W * .985 - r7.x) / r7.w - r.u);
  for (let i = 0; i < N; i++) {
    const g = rnd() * 6.28318, q = 1 + (rnd() - .5) * .05 * (rnd() < .2 ? 3 : 1); P[i * 2] = r.u + Math.cos(g) * r.a * q; P[i * 2 + 1] = r.v + Math.sin(g) * r.b * q;
    const t = rnd(), x = (1 - t) * (1 - t) * .437 + 2 * t * (1 - t) * .555 + t * t * .655, y = (1 - t) * (1 - t) * .735 + 2 * t * (1 - t) * .80 + t * t * 1.0; T[i * 2] = x + (rnd() - .5) * .008; T[i * 2 + 1] = y + (rnd() - .5) * .008;
  }
  put('R', P); put('T', T); G.ring = r;
}
// [откуда, куда, s0, s1, появление, исчезновение, разлёт, подъём]
const FLY = [['W', 'S', 90, 1580, [90, 420], [2620, 2980], .07, .10], ['T', 'R', 13420, 14150, [13420, 13620], [14650, 14650], .03, .10], ['R', 'W', 14650, 15900, [0, 1], [16020, 16320], .13, .08]];

/* ---------- фильм и резкие кадры станций ---------- */
let film = null, filmOn = false, shown = null, phase = 0, inLoop = false, pin = null, pinT = 0, sk = 1, skId = 0, lastQ = 0, lastF = -1;
const stills = {}, STILLS = [0, 1, 3, 4, 5, 7, 8, 2];
async function still(k) {
  if (stills[k]) return stills[k].p;
  const o = stills[k] = { t: null }; o.p = grab('assets/still/k' + k + (lite ? '-m' : '') + '.webp').then(r => r.blob()).then(b => createImageBitmap(b)).then(im => { o.t = tex(im); im.close(); tick(); }).catch(() => { delete stills[k]; });
  return o.p;
}
function nearStills(s) { for (const k of STILLS) { const d = Math.abs(STILL_S[k] - s); if (d < 2600) still(k); else if (d > 5200 && stills[k] && stills[k].t && filmOn && k > 0) { gl.deleteTexture(stills[k].t); delete stills[k]; } } }
const loading = new Set(), rest = {};
function feed() { // отрезки грузятся по два, ближайшие к месту чтения - первыми
  if (!filmOn) return; const cur = film.gopOf[clamp(Math.round(lastQ), 0, film.total - 1)].si;
  while (loading.size < 2) {
    let best = -1, bd = 99; for (let i = 0; i < 8; i++) if (!film.loaded(i) && !loading.has(i) && !(rest[i] > performance.now())) { const d = i >= cur ? i - cur : (cur - i) * 1.6 + .5; if (d < bd) { bd = d; best = i; } }
    if (best < 0) return; const n = best; loading.add(n); film.load(n, 'assets/film/s' + (n + 1) + (lite ? '-m' : '') + '.mp4').then(ok => { loading.delete(n); if (!ok) rest[n] = performance.now() + 20000; tick(); feed(); });
  }
}
const PICK = { a: null, b: null, mix: 0, shp: 0, sk: 0, s: null, busy: false };
function pick(s, p, now, dt, vel) {
  const o = PICK; o.b = null; o.mix = 0; o.shp = 0; o.busy = false; let slot = null, slot2 = null, fr = 0;
  const loop = filmOn && s > LS + 1 && s < LE - 1;
  if (loop !== inLoop) { if (loop) phase = 0; else if (shown) { pin = shown; pinT = now; film.pin(pin); } inLoop = loop; }
  if (filmOn) {
    if (loop) {
      phase = (phase + dt * .024 * (1 + Math.min(1.6, Math.abs(vel) * .03))) % LOOP; const f = L0 + Math.floor(phase); lastQ = f;
      film.need(f, [f, L0 + (Math.floor(phase) + 6) % LOOP, L0 + (Math.floor(phase) + 12) % LOOP], false); slot = film.get(f, 5); o.busy = true;
    } else {
      const v = p.q - lastQ, dir = v < 0 ? -1 : 1, av = Math.abs(v), q = p.q + (Math.round(p.q) - p.q) * (1 - clamp(av / .2)), i = Math.floor(q); fr = q - i; lastQ = p.q;
      const n = Math.round(q); film.need(n, pin ? [n, n + 6 * dir, n + 12 * dir] : [n, n + 6 * dir, n + 12 * dir, n - 6 * dir], av > 5);
      if (fr > .04 && fr < .96 && av < 1.1) { slot = film.get(i, 0); slot2 = film.get(i + 1, 0); if (!slot || !slot2) slot = slot2 = null; }
      if (!slot) { slot2 = null; slot = film.get(n, av > 5 ? 9 : 5); }
      if (av > 0 && av < .2) o.busy = true;
    }
  }
  if (slot) {
    shown = slot; o.a = slot.t; o.shp = .55; if (slot2) { o.b = slot2.t; o.mix = fr; }
    if (pin) { const m = (now - pinT) / 280; if (m >= 1) { pin = null; film.pin(null); } else { o.a = pin.t; o.b = slot.t; o.mix = ss(0, 1, m); o.busy = true; } }
  } else if (shown && shown.f >= 0 && Math.abs(shown.f - p.q) < 26) { o.a = shown.t; o.shp = .55; o.busy = true; }
  else { // фильма ещё нет: плавная смена резких кадров
    const a = stills[p.a] && stills[p.a].t, b = stills[p.b] && stills[p.b].t; o.a = a || b; o.b = b || a; o.mix = ss(.25, .75, p.t); if (!o.a) o.a = (stills[0] && stills[0].t) || blank;
  }
  const want = !loop && p.still >= 0 && stills[p.still] && stills[p.still].t ? 1 : 0; if (want && skId !== p.still) { skId = p.still; sk = o.shp ? 0 : 1; }
  sk = o.shp || want ? sk + (want - sk) * (1 - Math.exp(-dt / (want ? 90 : 30))) : 0; if (Math.abs(want - sk) < .01) sk = want; else o.busy = true;
  o.s = stills[skId] && stills[skId].t; o.sk = o.s ? sk : 0; return o;
}

/* ---------- элементы поверх ---------- */
const E = {}; ['road', 'finder', 'focus', 'prints', 'net', 'ring', 'ringG', 'rTick', 'rBase', 'rArc', 'k1', 'k2', 'k3', 'k4', 'k5', 'intro', 'outro', 'hint', 'flash', 'cut', 'rail'].forEach(k => E[k] = $(k));
/* Ролики проектов рисуются в canvas: <video> под 3D-поворотом ронял Chrome до 30 кадров в секунду (замер 22.12: 27 медленных кадров из 129, без него 0 из 156). */
function clip(c) {
  const v = document.createElement('video'), x = c.getContext('2d'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.className = 'src'; v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; stage.append(v);
  const fit = (o, w, h) => { const k = Math.max(954 / w, 714 / h), a = 954 / k, b = 714 / k; x.drawImage(o, (w - a) / 2, (h - b) / 2, a, b, 3, 3, 954, 714); }; // кайма 3 px прозрачная: край карточки под поворотом сглажен
  const im = new Image(); im.onload = () => { if (!v.currentTime) fit(im, im.naturalWidth, im.naturalHeight); }; im.src = c.dataset.p;
  v._load = () => { if (!v.src) { v.src = c.dataset.v; v.preload = 'auto'; } }; const draw = () => { if (v.readyState > 1) fit(v, v.videoWidth, v.videoHeight); };
  if (v.requestVideoFrameCallback) { const cb = () => { draw(); v.requestVideoFrameCallback(cb); }; v.requestVideoFrameCallback(cb); } else v.addEventListener('timeupdate', draw);
  return v;
}
const cards = [...document.querySelectorAll('.pc')].map(el => ({ el, v: clip(el.querySelector('canvas')), parts: [...el.children], on: false })), shots = [...E.prints.children], sig = [...E.net.children], rails = [...E.rail.querySelectorAll('a')];
const on = (el, v) => { v = !!v; if (el._on !== v) { el._on = v; el.classList.toggle('on', v); } };
const op = (el, v) => { v = clamp(v); const t = v.toFixed(3); if (el._o !== t) { el._o = t; el.style.opacity = t; el.style.visibility = v > .003 ? 'visible' : 'hidden'; } };
const tr = (el, t) => { if (el._t !== t) { el._t = t; el.style.transform = t; } };
// метки соцсетей: [u, v основания, высота шеста в долях экрана]
const NET = { wide: [[.388, .56, .19], [.583, .552, .12], [.628, .405, .15], [.745, .548, .18], [.668, .628, .075]], tall: [[.405, .565, .07], [.562, .55, .09], [.525, .47, .10], [.462, .485, .19], [.54, .60, .03]] };
function layout() {
  G.W = innerWidth; G.H = stage.clientHeight; G.tall = G.W / G.H < .95; G.k = G.tall ? .82 : 1; root.classList.toggle('tall', G.tall);
  const { W, H } = G; G.d = Math.min(devicePixelRatio || 1, G.tall ? 2 : 1.75, Math.sqrt(5.6e6 / (W * H)));
  section.style.height = (CSS.supports('height', '100lvh') ? 'calc(100lvh + ' : 'calc(100vh + ') + toP(LEN) * G.k + 'px)';
  if (gl && !G.lost) { cv.width = Math.round(W * G.d); cv.height = Math.round(H * G.d); gl.viewport(0, 0, cv.width, cv.height); }
  const r3 = restRect(3), r4 = restRect(4), r7 = restRect(7), r1 = restRect(1), r0 = restRect(0);
  // тексты
  [E.k1, E.k2, E.k3].forEach(el => { el.style.cssText = ''; });
  if (G.tall) { [[E.k1, r1], [E.k2, r3], [E.k3, r4]].forEach(([el, r]) => { el.style.top = Math.round(r.y + r.h * .96) + 'px'; }); E.intro.style.top = Math.round(r0.y + r0.h * .98) + 'px'; }
  else { E.k3.style.left = Math.round(r4.x + r4.w * .168) + 'px'; E.k3.style.top = Math.round(r4.y + r4.h * .365) + 'px'; E.k3.style.width = Math.round(r4.w * .43) + 'px'; E.intro.style.top = ''; }
  // итоговая рамка
  const top = G.tall ? 86 : 92, fw = G.tall ? W - 32 : Math.min(W * .74, (H - top - Math.max(150, H * .2)) * A), fh = fw / A; G.end = { cx: W / 2, cy: G.tall ? Math.max(top + fh / 2, H * .34) : top + fh / 2, w: fw };
  E.outro.style.cssText = G.tall ? 'left:24px;right:24px;top:' + Math.round(G.end.cy + fh / 2 + 28) + 'px' : 'left:' + Math.round((W - fw) / 2) + 'px;right:' + Math.round((W - fw) / 2) + 'px;bottom:auto;top:' + Math.round(top + fh + 34) + 'px';
  // видоискатель
  const f = { x: r3.x + .225 * r3.w, y: r3.y + .2 * r3.h, w: .69 * r3.w, h: .62 * r3.h }; f.w = Math.min(f.w, W - f.x - (G.tall ? 14 : W * .045)); if (G.tall) { f.w += f.x - 14; f.x = 14; }
  Object.assign(E.finder.style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px' }); G.foc = [[.335, .60], [.612, .64]].map(([u, v]) => 'translate(' + (r3.x + u * r3.w - f.x).toFixed(1) + 'px,' + (r3.y + v * r3.h - f.y).toFixed(1) + 'px)');
  if (G.tall) E.prints.style.top = Math.round(r3.y + r3.h * .6) + 'px'; else E.prints.style.top = '';
  // метки
  (G.tall ? NET.tall : NET.wide).forEach(([u, v, h], i) => { const el = sig[i], hp = Math.round(h * H); el.style.height = hp + 'px'; el.style.transform = 'translate(' + (r7.x + u * r7.w).toFixed(1) + 'px,' + (r7.y + v * r7.h - hp).toFixed(1) + 'px)'; });
  // кольцо
  if (gl && !G.lost) buildRing(); const q = G.ring || RING(), cx = r7.x + q.u * r7.w, cy = r7.y + q.v * r7.h, rx = q.a * r7.w, ry = q.b * r7.h; let d = '', tk = '';
  for (let i = 0; i <= 120; i++) { const g = -Math.PI / 2 + i / 120 * Math.PI * 2; d += (i ? 'L' : 'M') + (cx + Math.cos(g) * rx).toFixed(1) + ' ' + (cy + Math.sin(g) * ry).toFixed(1); }
  for (let i = 0; i < 72; i++) { const g = i / 72 * Math.PI * 2, k = i % 6 ? 1.022 : 1.045; tk += 'M' + (cx + Math.cos(g) * rx * 1.012).toFixed(1) + ' ' + (cy + Math.sin(g) * ry * 1.012).toFixed(1) + 'L' + (cx + Math.cos(g) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(g) * ry * k).toFixed(1); }
  E.rBase.setAttribute('d', d); E.rArc.setAttribute('d', d); E.rTick.setAttribute('d', tk); G.arc = E.rArc.getTotalLength(); E.rArc.style.strokeDasharray = G.arc;
  // проекты
  const r5 = restRect(5); G.vx = G.tall ? W / 2 : r5.x + .47 * r5.w; G.vy = r5.y + .455 * r5.h; G.P = Math.max(700, W * .8); E.road.style.perspective = G.P + 'px'; E.road.style.perspectiveOrigin = G.vx + 'px ' + G.vy + 'px';
  G.cw = G.tall ? Math.min(W * .76, H * .5) : Math.min(W * .325, H * .6, 1000); cards.forEach(c => { c.el.style.width = G.cw + 'px'; c.h = c.el.offsetHeight; });
}
function roadCards(s) {
  const act = s > LS - 250 && s < LE + 700; if (E.road._a !== act) { E.road._a = act; E.road.style.visibility = act ? 'visible' : 'hidden'; }
  cards.forEach((c, i) => {
    const t = (s - (LS - 40) - i * 840) / 1330, vis = act && t > 0 && t < 1; let o = 0;
    if (vis) {
      const z = t < .4 ? lerp(-5800, -230, 1 - Math.pow(1 - t / .4, 3)) : t < .72 ? lerp(-230, 0, (t - .4) / .32) : lerp(0, G.P * .56, Math.pow((t - .72) / .28, 1.8)), sd = i % 2 ? 1 : -1;
      const x = G.vx + (G.tall ? sd * G.W * .012 : sd > 0 ? G.W * .318 : -G.W * .268) - G.cw / 2, y = G.tall ? Math.max(82, G.vy - G.H * .13 - c.h / 2) : Math.max(G.H * .1, G.vy - G.H * .075 - c.h / 2);
      tr(c.el, 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateY(' + (G.tall ? 0 : -sd * 13) + 'deg)');
      if (reduce) { tr(c.el, 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'); c.parts.forEach(e => op(e, ss(.2, .3, t) * (1 - ss(.8, .9, t)))); return; }
      o = ss(-5600, -3300, z) * (1 - (G.tall ? ss(.73, .84, t) : ss(G.P * .26, G.P * .53, z)));
    }
    // прозрачность - на частях, а не на всей карточке: группа с видео под 3D-поворотом рисуется в отдельный буфер и роняла кадры до 30 в секунду
    c.parts.forEach(e => op(e, o)); const pl = o > .05 && t < .8 && !reduce; if (c.on !== pl) { c.on = pl; if (pl) { c.v._load(); c.v.play().catch(() => { c.on = false; }); } else c.v.pause(); }
  });
}
function flash() { if (!reduce) E.flash.animate([{ opacity: 0 }, { opacity: .96, offset: .1 }, { opacity: .5, offset: .3 }, { opacity: 0 }], { duration: 560, easing: 'ease-out' }); }

/* ---------- кадр ---------- */
let target = 0, smooth = 0, prevS = 0, raf = 0, last = 0, t0 = 0, ready = false, seen = true, mx = 0, my = 0, tmx = 0, tmy = 0;
function render(s, now, dt) {
  const { W, H } = G, p = at(s), a = rectAt(p.a), b = rectAt(p.b), F = ss(15700, 16450, s), vel = s - prevS;
  let cx = lerp(a.cx, b.cx, p.t), cy = lerp(a.cy, b.cy, p.t), w = Math.exp(lerp(Math.log(a.w), Math.log(b.w), p.t));
  if (F > 0) { cx = lerp(cx, G.end.cx, F); cy = lerp(cy, G.end.cy, F); w = lerp(w, G.end.w, F); }
  const ox = G.tall ? 0 : -mx * 20 * (1 - F), oy = G.tall ? 0 : -my * 11 * (1 - F), h = w / A;
  R.w = w; R.h = h; R.x = cx - w / 2 + ox; R.y = cy - h / 2 + oy;
  const live = gl && !G.lost, pk = live ? pick(s, p, now, dt, vel) : { busy: false }; let busy = pk.busy;
  let fly = null; for (const f of FLY) if (s >= f[2] && s < f[5][1]) fly = f;
  if (live) {
    const u = SP.u, e = 1 - F, bnd = (g, k, z) => clamp((g + k * .3) / k) * z * e;
    gl.useProgram(SP.p); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const l = SP.a('aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    [[pk.a || blank, u.uA], [pk.b || pk.a || blank, u.uB], [pk.s || blank, u.uS], [wordT || blank, u.uWord], [maskT || blank, u.uMask]].forEach(([t, loc], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, i); }); gl.activeTexture(gl.TEXTURE0);
    gl.uniform4f(u.uRect, R.x, R.y, w, h); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uD, G.d); gl.uniform2f(u.uTx, lite ? 1 / 1440 : 1 / 1920, lite ? 1 / 810 : 1 / 1080);
    const gx = lerp(a.cx - a.w / 2, b.cx - b.w / 2, p.t), gt = cy - h / 2, gb = H - cy - h / 2;
    gl.uniform4f(u.uFade, !G.tall && gx > -W * .012 ? bnd(gx, W * .07, W * .2) : 0, 0, gt > 1 ? bnd(gt, H * .05, h * .16) : 0, gb > 1 ? bnd(gb, H * .05, h * (G.tall ? .24 : .16)) : 0);
    const dark = ss(1230, 1640, s) - ss(2620, 3050, s), txt = Math.max(ss(1250, 1600, s) * (1 - ss(2950, 3300, s)), ss(4100, 4400, s) * (1 - ss(5450, 5800, s)), ss(12100, 12500, s) * (1 - ss(14550, 14900, s)));
    gl.uniform4f(u.uShade, G.tall ? 0 : txt * .82, .56, G.tall ? .92 * ss(12100, 12500, s) * (1 - ss(14550, 14900, s)) : .62 * (1 - ss(150, 700, s)), G.tall ? .46 : .74);
    gl.uniform4f(u.uScr, 0, 0, 0, G.tall ? 0 : .62 * ss(6500, 6750, s) * (1 - ss(7600, 7900, s)));
    gl.uniform1f(u.uMix, pk.mix); gl.uniform1f(u.uSk, pk.sk); gl.uniform1f(u.uShp, pk.shp); gl.uniform1f(u.uRad, 20 * F); gl.uniform1f(u.uDim, 1 - .56 * dark);
    const tq = clamp(p.q, 0, 40), t0k = TRK[Math.floor(tq)], t1k = TRK[Math.ceil(tq)], tk = s < 2000 ? t0k.map((v, i) => lerp(v, t1k[i], tq % 1)) : [1, 0, 0]; gl.uniform3fv(u.uTk, tk); gl.uniform1f(u.uSeed, busy ? now % 97 : 0);
    const home = (s < 460 ? 1 : ss(15650, 15800, s)) * (reduce ? 0 : 1); gl.uniform1f(u.uLime, ss(2500, 2560, s) * (1 - ss(3380, 3420, s))); gl.uniform1f(u.uTw, home); gl.uniform1f(u.uT, now * .001 % 1000); if (home > 0) busy = true;
    const wEnd = ss(15700, 16250, s); gl.uniform1f(u.uWA, wordT && (s < 560 || wEnd > 0) ? 1 : 0); const born = reduce ? 1 : ss(150, 1500, now - t0); if (born < 1) busy = true; gl.uniform1f(u.uWD, s < 560 ? Math.max(ss(50, 540, s), 1 - born) : 1 - wEnd); gl.uniform4f(u.uWR, WR.x, WR.y, WR.w, WR.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (fly && buf.S && buf.W && !reduce) {
      const q = PP.u, al = ss(fly[4][0], fly[4][1], s) * (1 - (fly[5][0] === fly[5][1] ? 0 : ss(fly[5][0], fly[5][1], s))); gl.useProgram(PP.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (const [n, k, z] of [['aA', fly[0], 2], ['aB', fly[1], 2], ['aR', 'Q', 4]]) { const i = PP.a(n); gl.bindBuffer(gl.ARRAY_BUFFER, buf[k]); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, z, gl.FLOAT, false, 0, 0); }
      gl.uniform4f(q.uRect, R.x, R.y, w, h); gl.uniform2f(q.uRes, W, H); gl.uniform1f(q.uD, G.d); gl.uniform1f(q.uM, clamp((s - fly[2]) / (fly[3] - fly[2]))); gl.uniform1f(q.uT, now * .001 % 1000); gl.uniform1f(q.uSize, G.tall ? 1.9 : 2.5); gl.uniform1f(q.uAlpha, al * .9); gl.uniform1f(q.uArc, fly[6]); gl.uniform3f(q.uTk, 1 + (tk[0] - 1) * .8, tk[1] * .8, tk[2] * .8); gl.uniform1f(q.uLift, fly[7]);
      gl.drawArrays(gl.POINTS, 0, N); busy = true;
    }
  }
  if (!live) { const k = p.still >= 0 ? p.still : p.t < .5 ? p.a : p.b; if (G.st !== k) { G.st = k; const im = $('first'); im.removeAttribute('srcset'); im.src = 'assets/still/k' + k + '-m.webp'; } } // без WebGL - смена кадров станций
  // события станций
  on(E.intro, s < 260); op(E.hint, 1 - ss(20, 200, s)); on(E.k1, s > 1480 && s < 3080); on(E.k2, s > 4230 && s < 5560); on(E.k3, s > 6620 && s < 7690); on(E.k4, s > 12300 && s < 13430); on(E.k5, s > 13520 && s < 14680); on(E.outro, s > 16200);
  on(E.finder, s > 4330 && s < 5480); if (G.foc) tr(E.focus, G.foc[s < 4960 ? 0 : 1]);
  [4760, 5140].forEach((x, i) => { if (prevS < x && s >= x && s - prevS < 500) flash(); on(shots[i], s >= x && s < 5620); });
  on(E.net, s > 12380 && s < 13440); on(E.rail, s > 1500 && s < 14900);
  const par = 'translate3d(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px,0)'; if (s > 4200 && s < 5700) tr(E.finder, par); if (s > 12200) { tr(E.net, par); tr(E.ringG, 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px)'); }
  const rp = ss(13560, 14480, s), ro = ss(13480, 13620, s) * (1 - ss(14600, 14760, s)); op(E.ring, ro); if (ro > 0) { const v = (G.arc * (1 - rp)).toFixed(1); if (E.rArc._d !== v) { E.rArc._d = v; E.rArc.style.strokeDashoffset = v; } }
  roadCards(s);
  const st = s < 1500 ? -1 : s < 3700 ? 0 : s < 5900 ? 1 : s < 8300 ? 2 : s < 11900 ? 3 : s < 13480 ? 4 : 5; rails.forEach((r, i) => on(r, i === st)); if (E.rail._q !== (st === 3 || st === 5)) { E.rail._q = st === 3 || st === 5; E.rail.classList.toggle('quiet', E.rail._q); }
  prevS = s; return busy;
}
const dist = () => clamp(-section.getBoundingClientRect().top, 0, section.offsetHeight - stage.clientHeight) / G.k;
const where = () => toS(dist());
function step(now) {
  raf = 0; if (!ready || !seen || document.hidden) return; const dt = Math.min(60, Math.max(1, now - last)); last = now;
  target = where(); smooth = reduce ? target : smooth + (target - smooth) * (1 - Math.exp(-dt / (G.touch ? 75 : 135))); if (Math.abs(target - smooth) < .35) smooth = target;
  mx += (tmx - mx) * (1 - Math.exp(-dt / 190)); my += (tmy - my) * (1 - Math.exp(-dt / 190));
  if (Math.floor(now / 400) !== step.n) { step.n = Math.floor(now / 400); nearStills(smooth); feed(); }
  const busy = render(smooth, now, dt); if (busy || smooth !== target || Math.abs(mx - tmx) + Math.abs(my - tmy) > .002) tick();
}
function tick() { if (!raf) { raf = requestAnimationFrame(step); } }

addEventListener('scroll', tick, { passive: true });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== G.W || stage.clientHeight !== G.H) { const s = smooth; layout(); jump(s); } tick(); }, 90); });
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || reduce) return; tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; tick(); }, { passive: true });
const hush = () => cards.forEach(c => { c.on = false; c.v.pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else { last = performance.now(); tick(); } });
addEventListener('pageshow', e => { if (e.persisted) { last = performance.now(); smooth = prevS = where(); tick(); } });
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) tick(); else hush(); }).observe(stage);
document.addEventListener('click', e => { const a = e.target.closest('[data-s]'); if (a) { e.preventDefault(); menu(false); go(+a.dataset.s); const h = document.querySelector(a.dataset.f || a.getAttribute('href')); if (h && h.tabIndex === -1) setTimeout(() => h.focus({ preventScroll: true }), 500); } else if (e.target.closest('.drawer a')) menu(false); });
const burger = $('burger'), menu = v => { root.classList.toggle('menu', v); burger.setAttribute('aria-expanded', v); }; burger.addEventListener('click', () => menu(!root.classList.contains('menu')));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); burger.focus(); } });
function jump(s) { scrollTo({ top: section.offsetTop + toP(s) * G.k, behavior: 'instant' }); target = smooth = prevS = clamp(s, 0, LEN); lastQ = at(smooth).q; nearStills(smooth); feed(); tick(); }
function go(s) {
  if (Math.abs(s - smooth) < 700) { scrollTo({ top: section.offsetTop + toP(s) * G.k, behavior: reduce ? 'auto' : 'smooth' }); return; }
  E.cut.style.opacity = '1'; const k = STILLS.reduce((a, b) => Math.abs(STILL_S[b] - s) < Math.abs(STILL_S[a] - s) ? b : a);
  setTimeout(async () => { jump(s); await Promise.race([still(k), new Promise(r => setTimeout(r, 1500))]); tick(); setTimeout(() => { E.cut.style.opacity = '0'; }, 90); }, 200);
}
// телефон может отобрать WebGL у вкладки в фоне: показываем кадры станций картинками, вернулся - перезагружаем на том же месте
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; filmOn = false; root.classList.remove('live'); root.classList.add('nogl'); tick(); });
cv.addEventListener('webglcontextrestored', () => location.reload());
window.V19 = { jump, go, len: LEN, ready: false, get s() { return smooth; }, get info() { return { film: filmOn, decoded: film && film.st.decoded, upMs: film && +(film.st.up / Math.max(1, film.st.decoded)).toFixed(2), mb: film && +(film.st.bytes / 1e6).toFixed(1), loop: inLoop, shown: shown && shown.f, q: +lastQ.toFixed(2), d: G.d, tall: G.tall }; } };

/* ---------- старт ---------- */
(async function () {
  layout(); if (!gl) { root.classList.add('nogl'); ready = true; V19.ready = true; tick(); return; }
  const Q = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) Q[i] = rnd(); put('Q', Q);
  const mask = grab('assets/still/k0-mask.png').then(r => r.blob()).then(b => createImageBitmap(b)).then(m => { maskT = tex(m); m.close(); tick(); }).catch(() => {});
  await Promise.all([still(0), document.fonts.load('800 100px Syne', 'MOTIVATION').catch(() => {}).then(buildWord), Promise.race([mask, new Promise(r => setTimeout(r, 1500))])]);
  ready = true; last = t0 = performance.now(); smooth = prevS = target = where(); lastQ = at(smooth).q; render(smooth, last, 16); root.classList.add('live'); V19.ready = true; tick();
  grab('assets/still/sketch.bin').then(r => r.arrayBuffer()).then(b => { const q = new Uint16Array(b), a = new Float32Array(N * 2); for (let i = 0; i < N * 2; i++) a[i] = q[i] / 65535; put('S', a); tick(); });
  document.fonts.ready.then(() => { if (cards.some(c => c.el.offsetHeight !== c.h)) layout(); tick(); });
  if (!reduce) {
    const set = (await (await grab('assets/film/index.json')).json())[lite ? 'm' : 'd'];
    const f = window.makeFilm(gl, set, { pool: lite ? 26 : 32, w: lite ? 1440 : 1920, h: lite ? 810 : 1080, onframe: tick, onfail: () => { filmOn = false; shown = pin = null; tick(); } });
    if (await f.start()) { film = f; filmOn = true; feed(); tick(); }
  }
  const q0 = new URLSearchParams(location.search).get('s'); if (q0) setTimeout(jump, 200, +q0); // ссылка сразу на место: ?s=7150
  setTimeout(() => nearStills(smooth), 1500);
  // ролики прогреваются по одному, пока страница стоит: первый запуск видео стоит 100 мс и не должен попасть в прокрутку
  (function warm(i) { const c = cards[i]; if (!c || reduce) return; if (smooth !== target || film && loading.size) return setTimeout(warm, 500, i); c.v._load(); c.v.play().then(() => setTimeout(() => { if (!c.on) c.v.pause(); warm(i + 1); }, 160)).catch(() => warm(i + 1)); })(0);
})().catch(e => { console.error(e); root.classList.add('nogl'); });
})();
