/* V23 «Vom All ins Pixel»: один непрерывный спуск - шлем, Земля, Европа, город, дом, студия, стол, планшет, пиксель.
   Двенадцать картинок вложены друг в друга, точка цели на экране стоит на месте. Объём настоящий: каждая картинка лежит на рельефе из карты
   глубины, поэтому крыши, головы и край шлема уходят мимо камеры быстрее, чем земля под ними.
   Единица сценария q - уровень: целое число = картинка закрыла окно. e - натуральный логарифм увеличения. */
(function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const $ = id => document.getElementById(id), root = document.documentElement;
const A = .5625, RAD = Math.PI / 180;

/* ---------- цепочка: место в родителе (центр, масштаб, поворот), высота рельефа, высота точки цели на карте, цвет под родителя ---------- */
const FIVE = [.5, .5, .22, 0];
const LV = [
  { n: 'l0', amp: .16, h0: .8 },
  { n: 'l1' },
  { n: 'l2', at: [.5, .5, .56, 0], g: [1.008, 1.011, 1.01], o: [-.004, -.005, -.0044] },
  { n: 'l3', at: [.498, .503, .25, 0], g: [1.268, 1.338, 1.295], o: [.076, .0502, .0268] },
  { n: 'l4', at: FIVE, g: [1.9, 1.9, 1.9], o: [-.0678, -.1211, -.1753] },
  { n: 'l5', at: FIVE, g: [1.9, 1.734, 1.198], o: [-.0642, -.1106, -.039] },
  { n: 'l6', at: FIVE, amp: .05, h0: .663, g: [.958, .98, .929], o: [-.0254, -.032, -.023] },
  { n: 'l7', at: FIVE, amp: .08, h0: .569, g: [1.112, 1.087, 1.027], o: [-.0116, -.0015, .0237] },
  { n: 'l8', at: FIVE, amp: .035, h0: .62, g: [1.18, 1.182, 1.145], o: [.0063, -.0074, .0067] },
  { n: 'l9', at: FIVE, amp: .12, h0: .914, g: [1.033, 1.035, 1.015], o: [-.0017, -.0031, -.0014] },
  { n: 'l10', at: [.4916, .4677, .165, -25.98], amp: .1, h0: .69, g: [1.7, 1.62, 1.5], o: [.09, .062, .04] },
  { n: 'l11', at: [.4998, .501, .272, 0], amp: .055, h0: .561, g: [.933, .956, .96], o: [.0958, .0442, .0066] }
];
const PAD = [.5, .5023, .2684, .1974], CELLS = 460;                       // экран планшета на l11 и число пикселей по длинной стороне
const BALL = [.4994, .5035, .263];                                        // земной шар на l1
const HELM = { d: { a: A, ball: [.5, .52, .0875], vis: [.5, .5235, .189, .1625], fade: [.7, .94] }, m: { a: 16 / 9, ball: [.5016, .514, .1475], vis: [.5, .514, .3165, .274], fade: [2, 3] } };
const HOLE = [.0205, .034, .9795, .948], ROOF = 25.98;                      // стекло крыши в координатах студии; поворот дома
const CITY = [[.336, .4556], [.3868, .632], [.6526, .398], [.571, .334], [.8114, .3928], [.6842, .5516], [.7364, .6641], [.6173, .6817], [.5585, .851], [.4445, .8359], [.6173, .1974], [.3162, .3137]];
const HOLD = 640, DQ = .0025, QN = 13;                                    // запас прокрутки под контактами, шаг таблицы, конец
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, lite = Math.min(screen.width, screen.height) < 820 || innerWidth < 821;
const section = $('cine'), stage = $('stage'), cv = $('gl'), first = $('first');
const G = { W: 1, H: 1, d: 1, k: 1, tall: false, K: 11.7, turn: 0 };
let C = null, Eq = [], N = 0, S = null, LEN = 1;

function chain(tall) {
  const h = tall ? HELM.m : HELM.d, s = h.ball[2] / BALL[2]; LV.forEach(l => { l.A = A; }); LV[0].A = h.a; LV[0].ball = h.ball; LV[0].vis = h.vis; LV[0].fade = h.fade; LV[1].ball = BALL;
  LV[1].at = [h.ball[0] - s * (BALL[0] - .5), h.ball[1] - s * (BALL[1] - .5) * A / h.a, s, 0]; LV[11].T = [PAD[0], PAD[1]];
  for (let i = 11; i > 0; i--) { const [x, y, k, r] = LV[i].at, dx = LV[i].T[0] - .5, dy = (LV[i].T[1] - .5) * LV[i].A, c = Math.cos(r * RAD), n = Math.sin(r * RAD); LV[i - 1].T = [x + k * (dx * c - dy * n), y + k * (dx * n + dy * c) / LV[i - 1].A]; }
  LV[0].k = 1; LV[0].rot = 0; for (let i = 1; i < 12; i++) { LV[i].k = LV[i - 1].k * LV[i].at[2]; LV[i].rot = LV[i - 1].rot + LV[i].at[3]; }
  for (let i = 2; i < 5; i++) { const b = LV[i - 1].ball, [x, y, k] = LV[i].at; LV[i].ball = [(b[0] - x) / k + .5, (b[1] - y) / k + .5, b[2] / k]; }
  for (let i = 0; i < 5; i++) { const l = LV[i], r = Math.hypot(l.T[0] - l.ball[0], (l.T[1] - l.ball[1]) * l.A) / l.ball[2]; l.top = Math.sqrt(Math.max(0, 1 - r * r)); }
}
const camAt = q => G.turn * ss(2.6, 10, q), theta = (i, q) => (camAt(q) + LV[i].rot) * RAD;
const cover = (i, q) => { const t = theta(i, q), c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)); return Math.max(G.W * c + G.H * s, (G.W * s + G.H * c) / LV[i].A); };
const eOf = q => { const i = Math.min(QN - 1, Math.max(0, Math.floor(q))); return lerp(Eq[i], Eq[i + 1], q - i); };
const qOf = e => { let i = 0; while (i < QN - 1 && e > Eq[i + 1]) i++; return clamp(i + (e - Eq[i]) / (Eq[i + 1] - Eq[i]), 0, QN); };
function script() {
  const K = G.K, m = G.tall, rate = Eq[12] - Eq[11], g = G.g = clamp(Math.log(G.m / (m ? 262 : 415)) / rate, .06, .56), at = x => K - g * x;   // g: за сколько до полного размера планшета его текст уже читается
  const pG = 980 / ((g * .33 + .1) * rate), pW = 780 / (g * .3 * rate), pP = 2250 / (g * .32 * rate);
  C = {
    text: { intro: [-9, .4], k1: [m ? 1.5 : 1.66, 2.66], k2: [5.45, 6.62], k3: [8.6, 9.32], k4: [9.97, 10.5] },
swipe: [[at(.72), at(.62)], [at(.36), at(.32)], [at(.235), at(.2)], [at(.12), at(.083)], [at(.008), at(-.03)]],
    // [уровень, пикселей прокрутки на единицу e]: где читают - дорога длиннее, но картинка нигде не стоит
    pace: [[0, 900], [.3, 860], [.7, 620], [1.3, 620], [1.8, 1300], [2.5, 1300], [2.95, 540], [5.1, 500], [5.5, 920], [6.5, 920], [7, 520], [8.3, 540], [8.65, 1200], [9.25, 1200], [9.5, 780], [9.9, 1100], [10.4, 1200], [10.65, 720], [K - g - .2, 820], [K - g - .1, pG], [at(.68), pG], [at(.6), pW], [at(.37), pW], [at(.31), pP], [at(.02), pP], [K + .06, 800], [12, 440], [QN, 370]],
    go: { social: 2.05, rund: 6.02, agentur: 8.95, foto: 10.16, grafik: at(.88), web: at(.49), projekte: at(.28), kontakt: QN }
  };
  C.marks = [C.text.k1[0], C.text.k2[0], C.text.k3[0], C.text.k4[0], K - g - .18, C.swipe[0][1], C.swipe[1][1]]; C.rail = [1.2, K + .05];
  C.st = [0, 2.05, 4, 6.02, 8, 8.95, 10.16, at(.88), at(.49), at(.28), at(.16), at(.045), QN];       // стоянки для режима «меньше движения» и для вида без WebGL
  N = Math.round(QN / DQ) + 1; S = new Float32Array(N);
  for (let n = 1, k = 0; n < N; n++) { const q = (n - .5) * DQ; while (k < C.pace.length - 2 && q > C.pace[k + 1][0]) k++; const [a, u] = C.pace[k], [b, v] = C.pace[k + 1], i = Math.min(QN - 1, Math.floor(q)); S[n] = S[n - 1] + lerp(u, v, clamp((q - a) / (b - a))) * (Eq[i + 1] - Eq[i]) * DQ; }
  LEN = S[N - 1] + HOLD;
}
const toQ = s => { let a = 0, b = N - 1; if (s >= S[b]) return QN; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } return (a + clamp((s - S[a]) / (S[b] - S[a]))) * DQ; };
const toS = q => { const n = clamp(q, 0, QN) / DQ, i = Math.floor(n); return i >= N - 1 ? S[N - 1] + HOLD * .5 : lerp(S[i], S[i + 1], n - i); };
const slideAt = q => { let v = 0; for (const [a, b] of C.swipe) v += ss(a, b, q); return v; };

/* ---------- WebGL ---------- */
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance' });
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;`;
const PLACE = `
uniform vec2 uT, uP, uRes, uTilt; uniform vec4 uM, uHt, uVis; uniform vec3 uBall; uniform float uTop, uWarp; uniform int uKind; uniform sampler2D uZ;
float zm(vec2 p){ return textureLod(uZ, p, 0.).r; }
float zs(vec2 p){ const vec2 e = vec2(.0021, .0037); return (zm(p) * 2. + zm(p + vec2(e.x, 0.)) + zm(p - vec2(e.x, 0.)) + zm(p + vec2(0., e.y)) + zm(p - vec2(0., e.y))) / 6.; }
float height(vec2 p){
  if (uKind == 0) { // шлем: Земля - шар в глубине забрала, край забрала ближе всего
    vec2 b = (p - uBall.xy) * vec2(1., uM.z) / uBall.z; float ball = uBall.z * (sqrt(max(0., 1. - dot(b, b))) - 1.), v = length((p - uVis.xy) * vec2(1., uM.z) / uVis.zw);
    return mix(mix(ball, .06, smoothstep(.56, 1., v)), .06 + (zs(p) - uHt.y) * uHt.x, smoothstep(.97, 1.07, v));
  }
  float h = 0.; if (uBall.z > 0.) { vec2 b = (p - uBall.xy) * vec2(1., uM.z) / uBall.z; h = uBall.z * (sqrt(max(0., 1. - dot(b, b))) - uTop); }
  if (uHt.x > 0.) h += (zs(p) - uHt.y) * uHt.x; return h;
}
vec4 place(vec2 p, float h){ // точка картинки на высоте h -> экран; всё, что выше цели, расходится от неё быстрее
  vec2 d = (p - uT) * vec2(1., uM.z); if (uWarp > 0.) d *= 1. + uWarp * vec2(mix(.066, .1, smoothstep(-.1, .1, d.x)), .072) * smoothstep(.004, .085, length(max(abs(d) - vec2(.146, .111), 0.))); d = (d + uTilt * h) / (1. - min(h / uM.w, .42));
  vec2 s = uP + vec2(d.x * uM.x - d.y * uM.y, d.x * uM.y + d.y * uM.x); return vec4(s / uRes * vec2(2., -2.) + vec2(-1., 1.), clamp(-h * 1.7, -.98, .98), 1.);
}`;
const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rnd(vec2 f, float s){ uvec3 v = uvec3(uint(f.x), uint(f.y), uint(s)); v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; return float(v.x) / 4294967295.; }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }`;
const LIME = 'const vec3 L = vec3(.8431, .9765, .0314);';
const SRC = {
  level: [HEAD + PLACE + `
in vec2 aP; out vec2 vUv; out float vZ;
void main(){ vUv = aP; vZ = uHt.x > 0. ? zm(aP) : 1.; gl_Position = place(aP, height(aP)); }`, HEAD + NOISE + LIME + `
in vec2 vUv; in float vZ; out vec4 o;
uniform sampler2D uTex; uniform int uKind; uniform vec2 uT, uP, uRes; uniform vec4 uM, uRing, uHole, uFl, uVis; uniform vec3 uG, uO, uBall, uFlat; uniform float uMatch, uA, uFe, uBl, uTime, uDpr, uPane, uOpen, uThru, uDim, uWipe, uEdge, uMorph, uThin, uInv; uniform vec2 uFade;
void main(){
  vec2 q = vUv; vec3 c;
  if (uKind == 0 && uMorph > 0.) { // Земля в забрале поворачивается к Европе и приближает её: под ней уже ждёт следующая картинка
    vec2 b = (q - uBall.xy) * vec2(1., uM.z) / uBall.z; float r = length(b); if (r < 1.) q = uBall.xy + mix(b, vec2(-.03, -.3) * uMorph + b * (1. - .66 * uMorph), smoothstep(1., .7, r)) * uBall.z / vec2(1., uM.z);
  }
  if (uBl > .002) { vec2 d = (q - uT) * uBl; float j = rnd(gl_FragCoord.xy, floor(uTime * 60.)); c = vec3(0.); for (int i = 0; i < 6; i++) c += texture(uTex, q - d * ((float(i) + j) / 6. - .4)).rgb; c /= 6.; } else c = texture(uTex, q).rgb;
  c = clamp(mix(c, c * uG + uO, uMatch), 0., 1.);
  c *= uEdge; float a = uA; vec2 e = min(q, 1. - q) * vec2(1., uM.z);
  if (uFe > 0.) { vec2 b = abs(q - .5) * 2.; b = b * b * b * b; a *= 1. - smoothstep(.7, 1., pow(b.x + b.y, .25) + (vn(q * vec2(15., 8.4) + 3.) * .6 + vn(q * vec2(41., 23.)) * .4 - .5) * .24); }
  if (uKind == 0) { c *= 1. - smoothstep(uFade.x, uFade.y, vUv.y); float v = length((q - uVis.xy) * vec2(1., uM.z) / uVis.zw); a *= max(smoothstep(.16, .34, vZ), 1. - smoothstep(1., 1.1, v)); }
  if (uKind == 1 || uKind == 2) { float r = length((q - uBall.xy) * vec2(1., uM.z)) / uBall.z; a *= 1. - smoothstep(1.012, 1.085, r); }
  if (uThin > 0.) { float l = max(c.r, max(c.g, c.b)); c = mix(c * min(1., mix(1., .24, uThin) / max(l, .01)), c * (1. + .2 * uThin), smoothstep(uThin * .46, .02 + uThin * .8, l)); }   // при увеличении огни дорог не расплываются, а истончаются
  if (uKind > 0 && uKind < 6) { float l = dot(c, vec3(.45, .4, .15)); c *= 1. + smoothstep(.22, .7, l) * .55 * (vn(q * vec2(620., 350.) + uTime * vec2(1.7, 1.1)) - .42); }   // огни городов мерцают
  if (uRing.y > 0.) { // лаймовый круг ложится на холмы и замыкается, пока читают «360-Grad»
    vec2 d = (q - uT) * vec2(1., uM.z); float r = length(d), w = uRing.w, an = fract(atan(d.x, -d.y) / 6.28319 + uRing.z), g = smoothstep(uRing.y, uRing.y - .004, an), R = uRing.x;
    float tick = (1. - smoothstep(w, w * 2., abs(fract(an * 36. + .5) - .5) / 36. * 6.28319 * r)) * step(R * .93, r) * step(r, R * .985);
    c = mix(c, L * uInv, max((1. - smoothstep(w * 1.3, w * 2.6, abs(r - R))) * g, tick * .8 * g) * uDim); c += L * .2 * g * step(r, R) * pow(r / R, 3.) * exp(-(uRing.y - an) * 9.) * uDim;
  }
  if (uFl.w > 0.) { vec2 d = (q - uFl.xy) * vec2(1., uM.z); c += (c * 1.8 + .1) * vec3(1., .97, .9) * uFl.w * exp(-dot(d, d) / uFl.z); }                       // вспышка фотографа
  if (uKind == 10) { // студия видна сквозь стекло крыши: проём лежит в плоскости крыши, половины стекла разъезжаются
    vec2 f = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr - uP, w = vec2(f.x * uFlat.x + f.y * uFlat.y, -f.x * uFlat.y + f.y * uFlat.x) / uFlat.z; w = w / vec2(1., uM.z) + uT; float px = .75 / uFlat.z;
    vec2 i = min(w - uHole.xy, uHole.zw - w) * vec2(1., uM.z); float rim = min(i.x, i.y), in_ = smoothstep(-px, px, rim); a = uA * mix(in_, 1., uThru);
    c *= mix(mix(.4, 1., smoothstep(0., .055, rim)), 1., uThru);
    if (uPane > 0.) {
      float hw = (uHole.z - uHole.x) * .5, m = uHole.x + hw, xl = w.x + uOpen * hw, xr = w.x - uOpen * hw, on = max(step(xl, m), step(m, xr)), x = xl <= m ? xl : xr;
      float fx = (x - uHole.x) / (hw * 2.) * 6., fy = (w.y - uHole.y) / (uHole.w - uHole.y) * 2.; vec2 b = vec2(abs(fract(fx + .5) - .5) / 6. * hw * 2., abs(fract(fy + .5) - .5) * .5 * (uHole.w - uHole.y) * uM.z);
      float bar = 1. - smoothstep(.0032, .0032 + px * 2., min(b.x, b.y)); bar = max(bar, 1. - smoothstep(.007, .007 + px * 2., abs(x - m)));
      float sky = smoothstep(.16, 0., abs(fract(x * .9 - w.y * .5 + .18) - .5)) * .5 + .5; vec3 g = c * .84 + vec3(.05, .075, .1) * sky; g = mix(g, vec3(.03, .035, .042), bar); c = mix(c, g, on * uPane);
    }
  }
  if (uKind == 11) { c *= 1. - uDim; a *= 1. - smoothstep(uWipe - .05, uWipe + .05, length((q - uT) * vec2(1., uM.z))); }
  o = vec4(c * a, a);
}`],
  quad: [HEAD + `
in vec2 aP; void main(){ gl_Position = vec4(aP * 2. - 1., 0., 1.); }`, ''],
  car: [HEAD + PLACE + `
in vec2 aP; out vec2 vUv; out vec2 vQ; uniform vec4 uRect; uniform vec2 uOff; uniform float uHc;
void main(){ vUv = aP; vQ = mix(uRect.xy, uRect.zw, aP) + uOff; gl_Position = place(vQ, uHc); }`, HEAD + `
in vec2 vUv; in vec2 vQ; out vec4 o; uniform sampler2D uTex; uniform float uA;
void main(){ vec4 t = texture(uTex, vUv); vec2 e = min(vQ, 1. - vQ); float a = t.a * uA * smoothstep(0., .1, e.x) * smoothstep(0., .14, e.y); o = vec4(t.rgb * a, a); }`],
  hand: [HEAD + PLACE + `
in vec2 aP; out vec2 vUv; uniform vec4 uRect; uniform vec3 uOff;
void main(){ vUv = aP * vec2(1., 1.4); vec2 w = vec2(.335, .98), p = mix(uRect.xy, uRect.zw, vUv), d = (p - w) * vec2(1., uM.z); float c = cos(uOff.z), s = sin(uOff.z); d = vec2(d.x * c - d.y * s, d.x * s + d.y * c); gl_Position = place(w + d / vec2(1., uM.z) + uOff.xy, .012); }`, HEAD + `
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uA;
void main(){ vec2 q = vUv; if (q.y > .995) q = vec2(q.x - (q.y - .995) * .33, .995); vec4 t = texture(uTex, q); o = vec4(t.rgb * t.a * uA, t.a); }`],
  dot: [HEAD + PLACE + `
in vec4 aP; out vec2 vA; uniform float uHc, uPt; void main(){ vA = aP.zw; gl_Position = place(aP.xy, uHc); gl_Position.z = 0.; gl_PointSize = uPt; }`, HEAD + `
in vec2 vA; out vec4 o; uniform float uA; void main(){ float r = length(gl_PointCoord - .5) * 2., k = smoothstep(.42, .16, r) + .3 * exp(-r * r * 5.) * smoothstep(1., .7, r); o = vec4(mix(vec3(1., .93, .74), vec3(1., .16, .07), vA.y) * k * vA.x * uA, 0.); }`],
  arc: [HEAD + PLACE + `
in vec2 aC; in vec3 aK; out vec3 vK; uniform float uW, uPt;
vec4 at(float t){ vec2 c = (aC - uT) * vec2(1., uM.z), b = vec2(-c.y, c.x); float n = length(c), k = 4. * t * (1. - t); b *= b.y > 0. ? -1. : 1.; vec2 p = uT + (c * t + b * k * .19) / vec2(1., uM.z); return place(p, height(p) + n * .2 * k); }
void main(){ vK = aK; vec4 a = at(aK.x), b = at(aK.x + .015); vec2 d = normalize((b.xy - a.xy) * uRes + 1e-5); a.xy += vec2(-d.y, d.x) * aK.y * uW / uRes * 2.; gl_Position = vec4(a.xy, 0., 1.); gl_PointSize = uPt; }`, HEAD + LIME + `
in vec3 vK; out vec4 o; uniform float uGrow, uA, uTime, uPt;
void main(){
  if (uPt > 0.) { float r = length(gl_PointCoord - .5) * 2., a = (1. - smoothstep(.24, .34, r)) + smoothstep(.98, .86, r) * smoothstep(.68, .8, r); a *= uA * smoothstep(.94, 1., uGrow - vK.z * .25); o = vec4(L * a, a * .6); return; }
  float g = (uGrow - vK.z * .25) - vK.x; if (g < 0.) discard; float s = 1. - smoothstep(.35, 1., abs(vK.y)), p = fract(uTime * .22 + vK.z * 3.7), k = exp(-abs(vK.x - p) * 16.) * step(vK.x, p + .02);
  float a = s * uA * (.62 + k * .9 + exp(-g * 14.) * .6); o = vec4(mix(L, vec3(1.), k * .6) * a, a * .5);
}`]
};
const FULL = {
  cloud: `out vec4 o; uniform sampler2D uTex; uniform vec2 uRes, uP, uOff; uniform vec3 uFlat; uniform float uDpr, uA;
void main(){ vec2 f = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr - uP, w = vec2(f.x * uFlat.x + f.y * uFlat.y, -f.x * uFlat.y + f.y * uFlat.x) / uFlat.z / vec2(1., .5625) + .5 + uOff;
  vec3 c = max(texture(uTex, w).rgb - .035, 0.) * vec3(.92, 1., 1.06); vec2 e = min(w, 1. - w); o = vec4(c * uA * smoothstep(0., .12, e.x) * smoothstep(0., .16, e.y), 1.); }`,
  stars: NOISE + `out vec4 o; uniform vec2 uRes, uP, uTilt; uniform float uDpr, uA, uTime, uE;
float st(vec2 p, float s, float k){ vec2 g = floor(p / s), f = p / s - g; float h = hash(g + k), r = mix(.35, 1.15, pow(hash(g + k + 3.1), 5.)); vec2 c = vec2(hash(g + k + 7.7), hash(g + k + 1.3)) * .8 + .1; float d = length((f - c) * s); return step(.62, h) * smoothstep(r + .7, r * .4, d) * (.25 + .75 * r) * (.8 + .2 * sin(uTime * (1. + 2. * h) + h * 50.)); }
void main(){ vec2 f = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr - uP; float v = st(f * (1. - uE * .05) + uTilt * 26. + 900., 46., 0.) * .8 + st(f * (1. - uE * .1) + uTilt * 52. + 700., 92., 5.); o = vec4(vec3(.86, .92, 1.) * v * uA, 1.); }`,
  pad: LIME + `out vec4 o; uniform vec2 uRes, uP; uniform vec3 uFlat; uniform float uDpr, uA, uCell, uGrid, uFlood, uInk; uniform vec4 uWord; uniform sampler2D uTex;
float box(vec2 d, vec2 h, float r){ vec2 q = abs(d) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 f = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr - uP, d = vec2(f.x * uFlat.x + f.y * uFlat.y, -f.x * uFlat.y + f.y * uFlat.x) / uFlat.z; float px = .7 / (uFlat.z * uDpr);
  float body = box(d, vec2(.1448, .1097), .0145), scr = box(d, vec2(.1342, .0987), .0045), a = smoothstep(px, -px, body);
  vec3 c = mix(vec3(.30, .30, .29), vec3(.022, .024, .026), smoothstep(-.0004, -.0016, body)); c += vec3(.05) * smoothstep(.0012, 0., abs(body + .0022));
  vec3 s = L;
  if (uGrid > 0.) { // матрица экрана: полосы красного, зелёного и синего
    vec2 g = d / uCell + .5, t = fract(g); float w = .8 / (uFlat.z * uDpr * uCell), k = t.x * 3., n = floor(k), v = box(vec2((fract(k) - .5) / 3., t.y - .5), vec2(.128, .44), .045);
    vec3 col = n < .5 ? vec3(1., .22, .12) * .94 : n < 1.5 ? mix(vec3(.45, 1., .10), L, uFlood) : vec3(.10, .15, .58) * .36; col *= mix(.9 + .2 * fract(sin(dot(floor(g) + n * .37, vec2(12.99, 78.23))) * 43758.5), 1., uFlood);
    s = mix(L, col * min(1., smoothstep(w, -w, v) * mix(.8 + .28 * smoothstep(.5, 0., abs(t.y - .5)), 1., uFlood) + exp(-max(v, 0.) * 22.) * .3) + L * .035 * (1. - smoothstep(w, -w, v)), uGrid);
  }
  if (uWord.z > 0.) { // «Bis ins letzte Pixel»: буквы собраны из точек этого же экрана, цель полёта - просвет между строками
    vec2 n = floor(d / uCell + .5), e = mix(d, n * uCell, uWord.w), z = vec2(e.x * uFlat.x - e.y * uFlat.y, e.x * uFlat.y + e.y * uFlat.x) / uWord.xy * .5 + .5;
    float t = textureLod(uTex, clamp(z, 0., 1.), mix(max(0., log2(float(textureSize(uTex, 0).x) / (2. * uWord.x * uFlat.z * uDpr))), 1.2, uWord.w)).a * step(max(abs(z.x - .5), abs(z.y - .5)), .5), on = step(fract(sin(dot(n, vec2(12.99, 78.23))) * 43758.5), uWord.z * 1.02);
    s = mix(s, vec3(.074, .067, .059), mix(t, smoothstep(.28, .72, t), uWord.w) * on);
  }
  c = mix(c, mix(s, vec3(.043, .047, .051), uInk), smoothstep(px, -px, scr)); float sh = .62 * exp(-max(box(d - vec2(.0012, .0022), vec2(.1448, .1097), .0145), 0.) * 190.) * (1. - a); o = vec4(c * a, a + sh) * uA;   // под планшетом - тень
}`,
  fx: NOISE + `out vec4 o; uniform vec2 uRes, uDir; uniform vec3 uSh; uniform float uDpr, uSeed, uA, uExp;
void main(){ vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr / uRes - .5; float m = 1. - uSh.z * smoothstep(uSh.x, uSh.y, dot(p, uDir)); m *= 1. - .34 * smoothstep(.36, .82, length(p * vec2(1., .9))) * uA;
  m *= 1. + (rnd(gl_FragCoord.xy, uSeed) - .5) * .075 * uA; o = vec4(vec3(min(m * uExp, 2.) * .5), 1.); }`
};
const PR = {}; let blank = null, grid = 0, arcN = 0, quadVao, gridVao, arcVao, dotVao, dotBuf;
function prog(v, f) {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p['s' + t] = s; });
  gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aC'); gl.bindAttribLocation(p, 2, 'aK'); gl.linkProgram(p); return p;
}
function ready(p) { // проверка после запуска всех сборок: так браузер собирает их параллельно
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([gl.getProgramInfoLog(p), gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]), gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER])].join('\n'));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const m = gl.getActiveUniform(p, i).name; u[m] = gl.getUniformLocation(p, m); } return { p, u };
}
function tex(src, mip) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
}
function setup() {
  const raw = {}; for (const k of ['level', 'car', 'hand', 'arc', 'dot']) raw[k] = prog(...SRC[k]); for (const k of ['cloud', 'stars', 'pad', 'fx']) raw[k] = prog(SRC.quad[0], HEAD + FULL[k]); for (const k in raw) PR[k] = ready(raw[k]);
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao); buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const nx = 288, ny = 162, v = new Float32Array((nx + 1) * (ny + 1) * 2), ix = new Uint16Array(nx * ny * 6); let k = 0; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { v[k++] = x / nx; v[k++] = y / ny; }
  k = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const a = y * (nx + 1) + x, b = a + nx + 1; ix[k++] = a; ix[k++] = b; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = b; ix[k++] = b + 1; }
  gridVao = gl.createVertexArray(); gl.bindVertexArray(gridVao); buf(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); buf(ix, gl.ELEMENT_ARRAY_BUFFER); grid = ix.length;
  const a = [], M = 40; CITY.forEach((c, n) => { const f = n / CITY.length; for (let j = 0; j < M; j++) for (const [t, s] of [[j, -1], [j, 1], [j + 1, -1], [j + 1, -1], [j, 1], [j + 1, 1]]) a.push(c[0], c[1], t / M, s, f); }); arcN = a.length / 5; CITY.forEach((c, n) => a.push(c[0], c[1], 1, 0, n / CITY.length));
  arcVao = gl.createVertexArray(); gl.bindVertexArray(arcVao); buf(new Float32Array(a)); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 20, 8);
  dotVao = gl.createVertexArray(); gl.bindVertexArray(dotVao); dotBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferData(gl.ARRAY_BUFFER, 22 * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = 2; blank = tex(c); for (const k in PR) { gl.useProgram(PR[k].p); if (PR[k].u.uTex) gl.uniform1i(PR[k].u.uTex, 0); if (PR[k].u.uZ) gl.uniform1i(PR[k].u.uZ, 1); }
}

/* ---------- картинки: ближайшие к месту чтения первыми, на видеокарту по одной и в спокойный кадр ---------- */
const grab = async u => { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; } catch (e) { if (k > 2) throw e; await new Promise(ok => setTimeout(ok, 250 << k)); } } };
const bmp = async u => { const b = await (await grab(u)).blob(); try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { return createImageBitmap(b); } };
const TX = {}, up = []; let busyLoad = 0;
const levelName = i => i === 0 && G.tall ? 'l0v' : LV[i].n, file = i => 'assets/l/' + levelName(i) + (i === 0 && G.tall ? '' : lite ? '-m' : '') + '.webp';
function want(key, url, mip) { const t = TX[key] = TX[key] || { t: null, a: 0 }; if (!t.p) { busyLoad++; t.p = bmp(url).then(im => new Promise(ok => { up.push(() => { t.t = tex(im, mip); if (im.close) im.close(); ok(); }); tick(); })).catch(() => { t.p = null; t.wait = performance.now() + 8000; }).finally(() => { busyLoad--; feed(); tick(); }); } return t.p; }
const level = i => Promise.all([want(levelName(i), file(i), true), LV[i].amp ? want(levelName(i) + 'z', 'assets/l/' + levelName(i) + '-z.webp') : 0]);
const have = i => { const t = TX[levelName(i)], z = TX[levelName(i) + 'z']; return t && t.t && (!LV[i].amp || (z && z.t)) ? t : null; };
function feed() {
  if (!gl || G.lost) return; const now = performance.now(), free = k => !TX[k] || (!TX[k].p && !(TX[k].wait > now)); while (busyLoad < 3) {
    let b = -1, d = 99; for (let i = 0; i < 12; i++) if (free(levelName(i)) || (LV[i].amp && free(levelName(i) + 'z'))) { const r = i >= q - 1 ? i - q + 1 : (q - i) * 1.5; if (r < d) { d = r; b = i; } }
    if (b < 0) { const x = [['cla', 1], ['clb', 1], ['clc', 1], ['car', 1], ['hand', 1]].find(([n]) => free(n)); if (!x) return; want(x[0], 'assets/l/' + x[0] + '.webp', true); continue; } level(b);
  }
}
const WORD = [344, 84, 4];                                                  // поле строки в точках экрана планшета и запас чёткости
function word() { // «Bis ins letzte Pixel» рисуется шрифтом страницы на холсте; просвет между строками - ровно посередине
  const c = document.createElement('canvas'), [w, h, k] = WORD; c.width = w * k; c.height = h * k; const x = c.getContext('2d'), F = p => x.font = '800 ' + p + 'px Syne'; F(100); const f = Math.floor(9400 * w * k / 100 / x.measureText('LETZTE PIXEL').width); F(f); x.textAlign = 'center'; x.fillStyle = '#000';
  const m = x.measureText('BIS'), cap = m.actualBoundingBoxAscent || f * .7, gap = 5.5 * k; x.fillText('BIS INS', c.width / 2, c.height / 2 - gap); x.fillText('LETZTE PIXEL', c.width / 2, c.height / 2 + gap + cap); TX.word = { t: tex(c, true), a: 1 };
}
const pump = calm => { if (up.length && (calm || up.length > 5 || (pump.t = (pump.t || 0) + 1) > 8)) { pump.t = 0; up.shift()(); } };

/* ---------- кадр на видеокарте ---------- */
const P = { x: 0, y: 0 }, tilt = [0, 0], OUT = {};
const sizeOf = (i, e) => LV[i].k * Math.exp(e);
const room = q => 1 + .24 * (1 - ss(9.3, 10.02, q));                       // студия глубже крыши: издали она крупнее проёма, у самой крыши сравнивается с ним
const shotAt = t => { const k = t % 7.4, f = k > .62 ? k - .62 : k; return k > 1.4 ? 0 : Math.exp(-f * 9) * (k > .62 ? 1 : .55); };   // вспышка: пробная и рабочая
function drawLevel(i, e, a, now, vb) {
  const l = LV[i], t = have(i), { p, u } = PR.level, m = i >= 10 ? room(q) : 1, S_ = sizeOf(i, e) * m, th = theta(i, q), deep = (m - 1) * S_ * .5, V = Math.max(G.W, G.H) * .9, fill = sizeOf(i, e) / cover(i, q);
  gl.useProgram(p); gl.bindVertexArray(gridVao); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, l.amp ? TX[levelName(i) + 'z'].t : blank);
  const c = Math.cos(th), s = Math.sin(th), b = l.ball || [0, 0, 0], tx = tilt[0] * c + tilt[1] * s, ty = -tilt[0] * s + tilt[1] * c;
  gl.uniform1i(u.uKind, i); gl.uniform2f(u.uT, l.T[0], l.T[1]); gl.uniform2f(u.uP, P.x - tilt[0] * deep, P.y - tilt[1] * deep); gl.uniform2f(u.uRes, G.W, G.H); gl.uniform2f(u.uTilt, tx, ty); gl.uniform4f(u.uM, S_ * c, S_ * s, l.A, V / S_);
  gl.uniform4f(u.uHt, l.amp || 0, l.h0 || 0, 0, 0); gl.uniform3f(u.uBall, ...b); gl.uniform1f(u.uTop, l.top || 0); gl.uniform4f(u.uVis, ...(l.vis || [0, 0, 1, 1])); gl.uniform1f(u.uDpr, G.d); gl.uniform1f(u.uTime, reduce ? 0 : now / 1000 % 900);
  gl.uniform3f(u.uG, ...(l.g || [1, 1, 1])); gl.uniform3f(u.uO, ...(l.o || [0, 0, 0])); gl.uniform1f(u.uMatch, !l.g ? 0 : i === 10 ? 1 - ss(9.62, 10, q) : 1 - ss(.6, 1.25, fill)); gl.uniform1f(u.uA, a); gl.uniform1f(u.uFe, i > 1 && i !== 10 ? .1 : 0); gl.uniform1f(u.uBl, vb);
  gl.uniform1f(u.uInv, 1 / OUT.exp); gl.uniform1f(u.uMorph, i === 0 ? ss(0, .36, q) : 0); gl.uniform1f(u.uThin, i > 1 && i < 5 ? ss(1.05, 3, fill) : 0); gl.uniform1f(u.uEdge, i > 1 && i < 9 ? 1 - (i < 5 ? .62 : .34) * ss(2, 4.3, fill) : 1); gl.uniform2f(u.uFade, ...(l.fade || [2, 3])); const rg = i === 6 ? ss(5.42, 5.6, q) * (1 - ss(6.5, 6.72, q)) : 0; gl.uniform4f(u.uRing, G.tall ? .105 : .155, rg > 0 ? .02 + .98 * ss(5.5, 6.12, q) : 0, 0, .75 / S_);
  const fl = i === 9 ? OUT.shot * (1 - ss(9.5, 9.7, q)) * .8 : i === 8 ? OUT.shot * .7 : i === 10 ? OUT.shot * ss(9.7, 10, q) * .9 : 0; gl.uniform4f(u.uFl, ...(i === 10 ? [.84, .27] : l.T), i === 10 ? .16 : i === 9 ? .0032 : .00012, fl);
  gl.uniform1f(u.uDim, i === 11 ? OUT.dim : rg); gl.uniform1f(u.uWarp, i === 11 ? 1 - ss(.84, 1.1, fill) : 0); gl.uniform1f(u.uWipe, lerp(.13, .72, ss(.46, .9, fill)));
  if (i === 10) { const F = sizeOf(10, e); gl.uniform4f(u.uHole, ...HOLE); gl.uniform3f(u.uFlat, c, s, F); gl.uniform1f(u.uOpen, OUT.open); gl.uniform1f(u.uPane, 1 - ss(9.93, 10.02, q)); gl.uniform1f(u.uThru, ss(1.1, 1.2, fill)); gl.uniform2f(u.uP, P.x - tilt[0] * deep, P.y - tilt[1] * deep); OUT.hole = [P.x, P.y]; }
  gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.drawElements(gl.TRIANGLES, grid, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST);
}
function common(u, i, e) { const l = LV[i], S_ = sizeOf(i, e), th = theta(i, q), c = Math.cos(th), s = Math.sin(th), b = l.ball || [0, 0, 0]; gl.uniform1i(u.uKind, i); gl.uniform2f(u.uT, l.T[0], l.T[1]); gl.uniform2f(u.uP, P.x, P.y); gl.uniform2f(u.uRes, G.W, G.H); gl.uniform2f(u.uTilt, tilt[0] * c + tilt[1] * s, -tilt[0] * s + tilt[1] * c); gl.uniform4f(u.uM, S_ * c, S_ * s, l.A, Math.max(G.W, G.H) * .9 / S_); if (u.uHt) gl.uniform4f(u.uHt, 0, 0, 0, 0); if (u.uBall) gl.uniform3f(u.uBall, ...b); if (u.uTop) gl.uniform1f(u.uTop, l.top || 0); return S_; }
const full = (n) => { gl.useProgram(PR[n].p); gl.bindVertexArray(quadVao); return PR[n].u; };
const flat = (u, S_, r) => gl.uniform3f(u.uFlat, Math.cos(r), Math.sin(r), S_);
/* огоньки машин на трассах: белые навстречу, красные прочь */
const ROADS = { 6: { p: [[.07, 1], [.2, .83], [.3, .64], [.33, .47], [.36, .34], [.43, .2], [.51, .1], [.53, 0]], n: 22, v: .021, lane: .0011, h: -.012, s: 3.4 }, 8: { p: [[1.02, -.12], [.83, .12], [.505, .53], [.15, .97], [.02, 1.13]], n: 7, v: .03, lane: .0035, h: -.012, s: 7 } };
const dots = new Float32Array(22 * 4);
function lights(i, e, a, tm) {
  const R_ = ROADS[i], F = sizeOf(i, e) / Math.max(G.W, G.H); if (F > 7) return; const L_ = R_.len || (R_.len = R_.p.slice(1).map((b, k) => Math.hypot(b[0] - R_.p[k][0], (b[1] - R_.p[k][1]) * A))), sum = L_.reduce((x, y) => x + y, 0);
  for (let n = 0; n < R_.n; n++) { const back = n % 2, f = ((n * .6180339 + tm * R_.v * (.8 + .4 * ((n * .37) % 1)) / sum) % 1 + 1) % 1; let d = (back ? 1 - f : f) * sum, k = 0; while (k < L_.length - 1 && d > L_[k]) d -= L_[k++]; const p = R_.p[k], b = R_.p[k + 1], t = d / L_[k], ux = (b[0] - p[0]) / L_[k], uy = (b[1] - p[1]) * A / L_[k], o = back ? R_.lane : -R_.lane; dots[n * 4] = lerp(p[0], b[0], t) - uy * o; dots[n * 4 + 1] = lerp(p[1], b[1], t) + ux * o / A; dots[n * 4 + 2] = Math.min(1, Math.min(f, 1 - f) * 12); dots[n * 4 + 3] = back; }
  const { p, u } = PR.dot; gl.useProgram(p); gl.bindVertexArray(dotVao); gl.bindBuffer(gl.ARRAY_BUFFER, dotBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots); common(u, i, e); gl.uniform1f(u.uHc, R_.h); gl.uniform1f(u.uPt, R_.s * G.d * clamp(F * 1.1, .8, 3.2)); gl.uniform1f(u.uA, a * ss(.5, .8, F) * (1 - ss(4, 6.5, F))); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, R_.n); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}
const CL = [['clb', 5.5, .4, 1.9], ['cla', 6.85, -.5, 4.1], ['clc', 7.8, .9, 2.4]];                     // облако, уровень, на котором камера проходит сквозь него, поворот, фаза
function paint(now) {
  const e = eOf(q), tm = now / 1000, pop = i => { const t = have(i); return t ? t.a : 0; }; OUT.exp = 1 + .34 * ss(4.4, 5.6, q) * (1 - ss(8.7, 9.3, q)); OUT.open = ss(9.52, 9.9, q); OUT.dim = .5 * ss(G.K - G.g * .8, G.K - G.g * .4, q); OUT.shot = reduce ? 0 : shotAt(tm);
  const f = []; for (let i = 0; i < 12; i++) f[i] = sizeOf(i, e) / cover(i, q);
  const show = i => pop(i) * (i === 0 ? 1 - ss(1.05, 1.5, q) : i === 1 ? ss(.17, .44, q) : i === 10 ? ss(9.24, 9.46, q) : i === 11 ? ss(.44, .5, f[i]) : ss(.24, .52, f[i]));
  let b = 0; for (let i = 0; i < 12; i++) if (f[i] > (i === 10 ? 1.3 : i < 3 ? 2.2 : 1.42) && show(i) > .999) b = i;
  const vb = reduce ? 0 : clamp(Math.abs(velE) * .011 - .003, 0, .11); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (q < 2.4) { const u = full('stars'); gl.uniform2f(u.uRes, G.W, G.H); gl.uniform2f(u.uP, P.x, P.y); gl.uniform2f(u.uTilt, tilt[0], tilt[1]); gl.uniform1f(u.uDpr, G.d); gl.uniform1f(u.uTime, reduce ? 0 : tm % 900); gl.uniform1f(u.uE, clamp(e - Eq[0], 0, 3)); gl.uniform1f(u.uA, 1 - ss(1.9, 2.4, q)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  for (let i = b; i < 12; i++) {
    const a = show(i); if (a <= 0) continue; drawLevel(i, e, a, now, vb); if (ROADS[i] && !reduce) lights(i, e, a, tm);
    if (i === 9 && q > 8.3 && q < 9.98 && !reduce && TX.car && TX.car.t) { // машина проезжает по улице у дома
      const { p, u } = PR.car, k = (tm % 9.5) / 6.2, x = .5 - 1.13 * k, ca = ss(.44, .32, x) * ss(-.63, -.5, x); if (k < 1 && ca > 0) { gl.useProgram(p); gl.bindVertexArray(quadVao); common(u, 9, e); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.car.t); gl.uniform4f(u.uRect, .42, .575, .70, .845); gl.uniform2f(u.uOff, x * .899, -x * .7787); gl.uniform1f(u.uHc, -.055); gl.uniform1f(u.uA, a * ca * ss(8.3, 8.55, q)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
  }
  if (q > G.K - G.g - .2 && q < G.K + .2 && TX.hand && TX.hand.t) { // рука входит в кадр и штрихует, пока читают «Grafikdesign»
    const { p, u } = PR.hand, k = 1 - ss(G.K - G.g - .19, G.K - G.g - .02, q), w = reduce ? 0 : Math.pow(.5 + .5 * Math.sin(tm * .9), 2) * (1 - k); gl.useProgram(p); gl.bindVertexArray(quadVao); common(u, 11, e); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.hand.t);
    gl.uniform4f(u.uRect, .1699, .5, .4, 1); gl.uniform3f(u.uOff, k * .1 + (reduce ? 0 : Math.sin(tm * .43) * .007), k * .66 - (reduce ? 0 : Math.sin(tm * .43) * .0045), k * .3 + w * (.013 * Math.sin(tm * 9.1) + .006 * Math.sin(tm * 14.3 + 1))); gl.uniform1f(u.uA, 1 - OUT.dim); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  if (q > 1.45 && q < 3.5) { // «Soziale Netzwerke»: дуги от агентства к городам поднимаются над землёй
    const { p, u } = PR.arc, a = ss(1.5, 1.7, q) * (1 - ss(2.75, 3.3, q)); if (a > 0) { gl.useProgram(p); gl.bindVertexArray(arcVao); common(u, 2, e); gl.uniform1f(u.uGrow, 1.3 * ss(1.55, 2.25, q)); gl.uniform1f(u.uA, a); gl.uniform1f(u.uTime, reduce ? 0 : tm % 900); gl.uniform1f(u.uW, G.tall ? 1.9 : 1.7 + G.W / 2400); gl.uniform1f(u.uPt, 0); gl.drawArrays(gl.TRIANGLES, 0, arcN); gl.uniform1f(u.uPt, 13 * G.d); gl.drawArrays(gl.POINTS, arcN, CITY.length); }
  }
  if (q > 4.2 && q < 7.9) { // облака проходят мимо камеры
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); for (const [n, qc, r, ph] of CL) { const ec = eOf(qc), z = Math.exp(ec - e) - 1; if (z <= .06 || !TX[n] || !TX[n].t) continue; const k = 1 / z, a = ss(.4, .95, k) * (1 - ss(2.4, 7, k)) * 1.05; if (a <= 0) continue; const u = full('cloud'); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX[n].t); gl.uniform2f(u.uRes, G.W, G.H); gl.uniform2f(u.uP, P.x + tilt[0] * 90 * k, P.y + tilt[1] * 90 * k); gl.uniform1f(u.uDpr, G.d); flat(u, Math.max(G.W, G.H / A) * 1.25 * (.55 + k), camAt(q) * RAD + r); gl.uniform2f(u.uOff, reduce ? 0 : Math.sin(tm * .02 + ph) * .03, reduce ? 0 : Math.cos(tm * .017 + ph) * .02); gl.uniform1f(u.uA, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  { // тень под текстом, зерно, экспозиция
    const u = full('fx'), k = 1 - ss(11.7, 12, q); gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); gl.uniform2f(u.uRes, G.W, G.H); gl.uniform1f(u.uDpr, G.d); gl.uniform2f(u.uDir, ...(OUT.dir || [0, 1]).slice(0, 2)); gl.uniform3f(u.uSh, G.tall ? -.02 : -.06, G.tall ? .34 : .36, OUT.shade * (G.tall ? .86 : .8)); gl.uniform1f(u.uSeed, reduce ? 3 : Math.floor(Math.random() * 9999)); gl.uniform1f(u.uExp, OUT.exp); gl.uniform1f(u.uA, k);  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  if (q > 9.98 && have(11)) { // планшет рисуется формулой: остаётся резким до самого пикселя
    const u = full('pad'), F = sizeOf(11, e), cell = PAD[2] / CELLS, cp = cell * F; gl.uniform2f(u.uRes, G.W, G.H); gl.uniform2f(u.uP, P.x, P.y); gl.uniform1f(u.uDpr, G.d); flat(u, F, theta(11, q)); gl.uniform1f(u.uA, ss(10, 10.2, q) * pop(11)); gl.uniform1f(u.uCell, cell); const sl = slideAt(q); gl.uniform1f(u.uInk, clamp(Math.min(sl - 1, 5 - sl))); gl.uniform1f(u.uGrid, q > G.K ? ss(4, 38, cp) : 0); gl.uniform1f(u.uFlood, ss(.35, 2.2, cp / Math.max(G.W, G.H)));
    const wd = TX.word && TX.word.t && cp < 260 ? ss(G.K + .006, G.K + .05, q) : 0, wk = G.tall ? .82 : 1; gl.uniform4f(u.uWord, WORD[0] / 2 * wk * cell, WORD[1] / 2 * wk * cell, wd, ss(2.4, 5.5, cp)); if (wd > 0) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.word.t); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

/* ---------- элементы поверх ---------- */
const E = {}; ['intro', 'k1', 'k2', 'k3', 'k4', 'pad', 'strip', 'dot', 'alt', 'hint', 'cut', 'rail', 'end'].forEach(k => E[k] = $(k)); E.endtext = document.querySelector('.endtext'); E.helm = document.querySelector('.helm');
const rails = [...E.rail.querySelectorAll('a')], VID = [...document.querySelectorAll('.pc video')].map(v => ({ v, on: false, load() { if (!v.src) { v.src = 'assets/video/case-' + v.dataset.n + '.mp4'; v.preload = 'auto'; } } })), slides = [...E.strip.children];
const on = (el, v) => { v = !!v; if (el._on !== v) { el._on = v; el.classList.toggle('on', v); } };
const op = (el, v) => { v = clamp(v); const t = v.toFixed(3); if (el._o !== t) { el._o = t; el.style.opacity = t; el.style.visibility = v > .003 ? 'visible' : 'hidden'; } };
const tr = (el, t) => { if (el._t !== t) { el._t = t; el.style.transform = t; } };
const SIDE = { k1: [-1, 0, .1], k2: [-1, 0, .09], k3: [-1, 0, .13], k4: [-.6, .8, .09] };
const FADE = { intro: [.01, .24], k1: [.16, .2], k2: [.13, .16], k3: [.12, .12], k4: [.1, .11] };
function texts(q) { // текст стоит на оси полёта: подходит из глубины, стоит, пока читают, и уходит мимо камеры
  const still = 1 - ss(2.6, 5, Math.abs(velE));   // при полёте по меню тексты по дороге не мелькают
  let sh = 0; for (const id in C.text) { const [a, b] = C.text[id], el = E[id], i = ss(a, a + FADE[id][0], q), o = ss(b - FADE[id][1], b, q), v = i * (1 - o) * (1 - o * .3) * still; op(el, v); if (v > 0) tr(el, i < 1 || o > 0 ? 'scale(' + (lerp(.84, 1, i) * lerp(1, 1.42, o * o)).toFixed(4) + ')' : 'none'); if (id !== 'intro') { const k = ss(a - .12, a + FADE[id][0], q) * (1 - ss(b - FADE[id][1], b + .06, q)); if (k > sh) { sh = k; OUT.dir = G.tall ? [0, 1] : SIDE[id]; } } } OUT.shade = sh * still;
}
function padBox(q) { const F = sizeOf(11, eOf(q)), w = (G.tall ? PAD[3] : PAD[2]) * F, h = (G.tall ? PAD[2] : PAD[3]) * F; return [P.x - w / 2, P.y - h / 2, w, h]; }
function pad(q) {
  const [x, y, w, h] = padBox(q), s = slideAt(q), n = Math.round(s), v = ss(G.K - G.g - .22, G.K - G.g - .12, q) * (s < 4.995 ? 1 : 0); op(E.pad, v);
  if (v > 0) { tr(E.pad, 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + (w / G.m).toFixed(5) + ')'); tr(E.strip, 'translateX(' + (-s * 100).toFixed(3) + '%)'); }
  slides.forEach((el, i) => { const vis = v > 0 && Math.abs(i - s) < 1; if (el._v !== vis) { el._v = vis; el.style.visibility = vis ? 'inherit' : 'hidden'; } });
  VID.forEach((o, i) => { const near = v > 0 && Math.abs(i + 2 - s) < 1.4, p = near && Math.abs(i + 2 - s) < .98 && !reduce; if (near) o.load(); if (o.on !== p) { o.on = p; if (p) o.v.play().catch(() => { o.on = false; }); else o.v.pause(); } });
  const hy = G.H < 430 ? 16 : 34; return [x < 72 && y < hy, x + w > G.W - (G.W < 1240 ? 240 : G.W * .2) && y < hy, y < 112 && y > 34 && q > G.K - G.g - .3];
}
const metres = e => { const x = e - Eq[10]; return 9 * Math.exp(-x) * (1 + 1.4 * ss(-9.5, -13.5, x)); };
function height(e) { const m = metres(e), r = (v, d) => v.toFixed(d).replace('.', ','), two = v => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / p) * p; }; return m >= 1e4 ? two(m / 1e3).toString().replace(/\B(?=(\d{3})+$)/g, '.') + ' km' : m >= 1e3 ? r(m / 1e3, 1) + ' km' : m >= 10 ? two(m) + ' m' : m >= 1 ? r(m, 1) + ' m' : m >= .01 ? Math.round(m * 100) + ' cm' : Math.max(1, Math.round(m * 1000)) + ' mm'; }

/* ---------- раскладка ---------- */
function layout() {
  G.W = innerWidth; G.H = stage.clientHeight; G.tall = G.W / G.H < 1; G.k = G.tall ? .82 : 1; G.turn = G.tall ? ROOF - 90 : ROOF; root.classList.toggle('tall', G.tall); chain(G.tall);
  const { W, H } = G, pw = G.tall ? PAD[3] : PAD[2], ph = G.tall ? PAD[2] : PAD[3]; G.d = Math.min(devicePixelRatio || 1, G.tall ? 2 : 1.75, Math.sqrt(5.6e6 / (W * H)));
  for (let i = 0; i < 12; i++) Eq[i] = Math.log(cover(i, i) / LV[i].k); Eq[12] = Math.log(Math.max(W / pw, H / ph) * 1.02 / LV[11].k); Eq[13] = Eq[12] + Math.log(CELLS) + 1.78;
  const F = Math.min((G.tall ? .7 : .83) * H / ph, .93 * W / pw); G.K = 11 + (Math.log(F / LV[11].k) - Eq[11]) / (Eq[12] - Eq[11]); G.m = F * pw; root.style.setProperty('--m', G.m.toFixed(1) + 'px'); script();
  section.style.height = (CSS.supports('height', '100lvh') ? 'calc(100lvh + ' : 'calc(100vh + ') + LEN * G.k + 'px)';
  if (gl && !G.lost) { cv.width = Math.round(W * G.d); cv.height = Math.round(H * G.d); }
  measure();
}
function measure() { // тексты растут от точки цели, поэтому центр их увеличения - она
  for (const id in C.text) { const el = E[id]; el.style.transformOrigin = (G.W / 2 - el.offsetLeft).toFixed(1) + 'px ' + (G.H * (G.tall ? .42 : .5) - el.offsetTop).toFixed(1) + 'px'; }
}
function aim(q) { // где на экране стоит цель: в шлеме - на Земле, у текстов - чуть в стороне от них
  const l = LV[0], w = cover(0, 0), x0 = G.W / 2 + (l.T[0] - .5) * w, y0 = G.H / 2 + (l.T[1] - .5) * l.A * w, t = ss(0, .9, q); let dx = 0, dy = 0;
  if (live) for (const id of ['k1', 'k2', 'k3', 'k4']) { const [a, b] = C.text[id], k = ss(a - .5, a + .1, q) * (1 - ss(b - .1, b + .35, q)); if (G.tall) dy = Math.max(dy, k * .1); else dx = Math.max(dx, k * SIDE[id][2]); }
  P.x = lerp(x0, G.W * (.5 + dx), t); P.y = lerp(y0, G.H * (.5 - dy), t);
}

/* ---------- кадр ---------- */
let target = 0, smooth = 0, base = 0, q = 0, drift = 0, velE = 0, raf = 0, last = 0, live = false, open = false, seen = true, mx = 0, my = 0, tmx = 0, tmy = 0, flight = null;
const nearest = v => C.st.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
function render(now) {
  let busy = false; aim(q); tilt[0] = -mx * .34 + (reduce ? 0 : Math.sin(now * .00041) * .035); tilt[1] = -my * .26 + (reduce ? 0 : Math.cos(now * .00033) * .03);
  texts(q); const lime = pad(q), e = eOf(q);
  if (live && !G.lost) { for (const k in TX) { const t = TX[k]; if (t.t && t.a < 1) { t.a = reduce ? 1 : Math.min(1, t.a + .06); busy = true; } } paint(now); } else still(q);
  const h = height(e); if (E.alt._h !== h) { E.alt._h = h; E.alt.textContent = h; } op(E.alt, ss(.42, .55, q) * (1 - ss(12.92, 13, q)) * (G.tall && lime[2] ? 0 : 1));
  const dv = ss(1, 1.3, q) * (1 - ss(8.3, 8.6, q)); op(E.dot, dv); if (dv > 0) tr(E.dot, 'translate(' + P.x.toFixed(1) + 'px,' + P.y.toFixed(1) + 'px)');
  const fin = base > 12.965; on(E.endtext, fin); on(E.helm, fin); E.end.style.visibility = fin ? 'visible' : 'hidden'; const cp = sizeOf(11, e) * PAD[2] / CELLS, pix = q > 12.14 && cp * .128 < (G.tall ? P.y - 14 : G.W * .5 - 20); root.classList.toggle('lime', lime[0] && !pix); root.classList.toggle('limer', lime[1] && !pix); root.classList.toggle('pix', pix); root.classList.toggle('bare', q > G.K + .02 && !pix);
  op(E.hint, 1 - ss(.02, .14, base)); on(E.rail, base > C.rail[0] && base < C.rail[1]); let st = -1; while (st < 6 && base >= C.marks[st + 1]) st++; rails.forEach((r, i) => on(r, i === st)); return busy;
}
function still(q) { // без WebGL: одна картинка, поставленная на своё место
  let i = 0; const e = eOf(q); for (let n = 1; n < 12; n++) if (sizeOf(n, e) / cover(n, q) > .74) i = n; const S_ = i > 9 ? sizeOf(i, e) : Math.max(sizeOf(i, e), cover(i, q) * 1.04), l = LV[i], src = 'assets/l/' + levelName(i) + (i === 0 && G.tall ? '' : '-m') + '.webp'; if (first.previousElementSibling) first.previousElementSibling.remove();
  if (first.getAttribute('src') !== src) first.src = src; first.style.cssText = 'max-width:none;object-fit:fill;width:' + S_.toFixed(1) + 'px;height:' + (S_ * l.A).toFixed(1) + 'px;transform-origin:' + l.T[0] * 100 + '% ' + l.T[1] * 100 + '%;transform:translate(' + (P.x - l.T[0] * S_).toFixed(1) + 'px,' + (P.y - l.T[1] * S_ * l.A).toFixed(1) + 'px) rotate(' + theta(i, q).toFixed(4) + 'rad)' + (i || G.tall ? '' : ';-webkit-mask-image:linear-gradient(#000 64%,transparent 90%);mask-image:linear-gradient(#000 64%,transparent 90%)');
}
const dist = () => clamp(-section.getBoundingClientRect().top, 0, section.offsetHeight - stage.clientHeight) / G.k;
const DRIFT = .13; // сколько уровня картинка проходит сама, пока человек стоит; у края текста останавливается
const calm = b => { if (b > C.swipe[0][0]) return b; let m = 1e9; for (const id in C.text) { const [a, z] = C.text[id]; if (b > a - .05 && b < z) m = Math.min(m, z - FADE[id][1] - .005); } m = Math.min(m, C.swipe[0][0] - .005); return m; };
const WARM = [1.4, 2.1, 5.8, 7, 8.2, 9.05, 9.7, 10.2, -1.05, -.5, 12.3, 12.9];
function step(now) {
  raf = 0; if (!open || !seen || document.hidden) return; const dt = Math.min(60, Math.max(1, now - last)); last = now;
  if (flight) { // полёт по меню: сквозь все уровни, а не склейкой
    const f = flight; f.t += dt; const k = clamp(f.t / f.T), z = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2, s = toS(k >= 1 ? f.q : qOf(lerp(f.a, f.b, z))); scrollTo({ top: section.offsetTop + s * G.k, behavior: 'instant' }); target = smooth = s; drift = 0; if (k >= 1) { flight = null; if (f.done) f.done(); }
  } else { target = dist(); smooth = reduce ? target : smooth + (target - smooth) * (1 - Math.exp(-dt * (touch ? .017 : .0105))); if (Math.abs(target - smooth) < .3) smooth = target; }
  let b = toQ(smooth); if (reduce || !live) b = nearest(b); const dq = b - base; base = b; if (dq > 0) drift = Math.max(0, drift - dq * .55); else if (dq < 0) drift = Math.max(0, drift + dq * .8);
  const lim = reduce || !live || base > 12 ? 0 : Math.min(DRIFT, Math.max(0, calm(base) - base)); if (drift < lim) drift = Math.min(lim, drift + .00003 * dt * Math.max(.12, 1 - drift / DRIFT) * (1 - Math.min(1, Math.abs(dq) * 200))); if (drift > lim) drift = Math.max(lim, drift - .0002 * dt);
  const nq = clamp(base + drift, 0, QN), ve = (eOf(nq) - eOf(q)) / dt * 1000; velE = lerp(velE, ve, 1 - Math.exp(-dt / 50)); q = nq; mx += (tmx - mx) * (1 - Math.exp(-dt / 210)); my += (tmy - my) * (1 - Math.exp(-dt / 210));
  if (Math.floor(now / 500) !== step.n) { step.n = Math.floor(now / 500); feed(); } if (live && !G.lost) pump(Math.abs(velE) < .5);
  if (live && !G.lost && WARM.length && !up.length && !busyLoad && !flight && Math.abs(velE) < .03) { const k = q, w = WARM.shift(); q = w < 0 ? G.K + w * G.g : w; aim(q); paint(now); q = k; }   // каждый шейдер один раз отрабатывает заранее, под обычным кадром
  const busy = render(now); if (!reduce && live ? base < 12.99 || smooth !== target || flight || busy : busy || up.length || smooth !== target) tick();
}
function tick() { if (!raf) raf = requestAnimationFrame(step); }

addEventListener('scroll', tick, { passive: true });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== G.W || stage.clientHeight !== G.H) { const at = base, K = G.K, g = G.g; layout(); if (live) feed(); jump(at > K - g - .2 && at < K + .05 ? G.K + (at - K) / g * G.g : at); } tick(); }, 90); });
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || reduce) return; tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; tick(); }, { passive: true });
for (const n of ['wheel', 'touchstart', 'keydown']) addEventListener(n, e => { if (flight && !(n === 'keydown' && ['Tab', 'Enter', ' ', 'Escape'].includes(e.key))) flight = null; }, { passive: true });
const hush = () => VID.forEach(o => { o.on = false; o.v.pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else { last = performance.now(); tick(); } });
addEventListener('pageshow', e => { if (e.persisted) { last = performance.now(); smooth = dist(); base = q = toQ(smooth); drift = 0; tick(); } });
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { last = performance.now(); tick(); } else hush(); }).observe(stage);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-q],[data-go]'); if (!a) return; e.preventDefault(); menu(false); const h = document.querySelector(a.getAttribute('href')); go(a.dataset.go ? C.go[a.dataset.go] : +a.dataset.q, () => { if (h && h.tabIndex === -1) h.focus({ preventScroll: true }); });
});
const burger = $('burger'), menu = v => { root.classList.toggle('menu', v); burger.setAttribute('aria-expanded', v); }; burger.addEventListener('click', () => menu(!root.classList.contains('menu')));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); burger.focus(); } });
function jump(v) { flight = null; const s = toS(v); scrollTo({ top: section.offsetTop + s * G.k, behavior: 'instant' }); target = smooth = s; base = q = clamp(v, 0, QN); drift = velE = 0; feed(); tick(); }
function go(v, done) {
  const a = eOf(base), b = eOf(v), D = Math.abs(b - a); if (!reduce && live) { flight = { a, b, q: v, t: 0, T: clamp(650 + D * 175, 900, 4200), done }; tick(); return; }
  E.cut.style.opacity = '1'; setTimeout(() => { jump(v); setTimeout(() => { E.cut.style.opacity = '0'; if (done) done(); }, 90); }, 200);
}
// телефон может отобрать WebGL у вкладки в фоне: показываем картинки, вернулся - перезагружаем на том же месте
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; live = false; root.classList.remove('live'); tick(); });
cv.addEventListener('webglcontextrestored', () => location.reload());
window.V23 = { jump, go, toS, ready: false, get K() { return G.K; }, get len() { return LEN * G.k; }, tick, hold(v) { drift = v; }, at(k) { return C.go[k]; }, get q() { return q; }, get g() { return G.g; }, get flying() { return !!flight; }, get info() { return { q: +q.toFixed(3), base: +base.toFixed(3), e: +eOf(q).toFixed(2), K: +G.K.toFixed(3), d: +G.d.toFixed(2), m: Math.round(G.m), tex: Object.keys(TX).filter(k => TX[k].t).length, wait: up.length + busyLoad, warm: WARM.length, tall: G.tall, Eq: Eq.map(x => +(x - Eq[0]).toFixed(2)).join(' ') }; } };

/* ---------- старт ---------- */
(async function () {
  if (gl) setup(); layout(); const go0 = () => { last = performance.now(); smooth = target = dist(); base = q = toQ(smooth); open = true; };
  if (!gl) { root.classList.add('flat'); go0(); V23.ready = true; tick(); document.fonts.ready.then(measure); return; }
  const first3 = [level(0), level(1)]; const drain = setInterval(() => { if (up.length) up.shift()(); }, 10); await Promise.all([...first3, document.fonts.ready.catch(() => {})]); clearInterval(drain); measure(); for (const k in TX) if (TX[k].t) TX[k].a = 1; try { word(); } catch (e) { console.warn(e); }
  live = true; go0(); render(last); root.classList.add('live'); V23.ready = true; feed(); tick();
  const at = new URLSearchParams(location.search).get('q'); if (at) setTimeout(jump, 200, +at); // ссылка сразу на место: ?q=9
  // ролики прогреваются по одному, пока страница стоит: первый запуск видео не должен попасть в прокрутку
  (function warm(i) { const o = VID[i]; if (!o || reduce) return; if (smooth !== target || busyLoad || up.length || flight) return setTimeout(warm, 500, i); o.load(); o.v.play().then(() => setTimeout(() => { if (!o.on) o.v.pause(); warm(i + 1); }, 160)).catch(() => warm(i + 1)); })(0);
})().catch(e => { console.error(e); });
})();
