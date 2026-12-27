/* V21 «Von der Skizze auf die Straße»: рисунок на столе становится машиной, она въезжает в монитор, едет ночью мимо светящихся работ
   агентства, над городом и по улице к воротам V&M. Фильм (около 1200 кадров) листает прокрутка и только вперёд; промежуточные кадры
   шейдер достраивает по карте движения. Тексты стоят внутри картинки: услуги показывает монитор на столе, проекты - щиты у дороги.
   Единица сценария q = кадр фильма. */
(function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const $ = id => document.getElementById(id), root = document.documentElement;

/* ---------- сценарий: у горизонтального и вертикального фильма свой счёт кадров ---------- */
const HOLD = 620;                                                        // запас прокрутки под контактами
const SC = {
  d: {
    n: 1205, st: [0, 112, 200, 322, 606, 812, 975, 1204],                // станции: на них же сняты кадры-заставки
    // [кадр, пикселей прокрутки на кадр]: где читают, дорога длиннее и картинка идёт медленнее, но никогда не стоит
    pace: [[0, 11], [44, 11], [62, 15], [84, 19], [150, 13], [166, 13], [196, 15], [262, 11], [284, 16], [330, 14], [345, 8], [548, 8], [560, 19], [676, 19], [692, 10], [742, 11], [768, 17], [836, 14], [850, 8], [926, 9], [940, 17], [1006, 14], [1020, 9], [1184, 8], [1204, 8]],
    text: { intro: [-9, 54], k1: [64, 150], k2: [162, 262], k3: [284, 334], k4: [752, 840], k5: [934, 1008] },
    go: { grafik: 104, web: 200, foto: 306, projekte: 578, social: 800, rund: 972, kontakt: 1204 },
    flash: 317, lime: 1197, tint: [1178, 1200], end: 1199, rail: [40, 1012], marks: [58, 156, 273, 548, 722, 900],
    up: [[-1, .34], [52, .34], [80, 0], [345, 0], [400, .34], [9e3, .34]]  // где картинка выше окна, какая её часть видна: 0 - верх
  },
  m: {
    n: 1226, st: [0, 120, 205, 356, 606, 843, 1000, 1225],
    pace: [[0, 12], [44, 12], [66, 16], [84, 19], [160, 14], [176, 14], [205, 16], [290, 11], [328, 18], [384, 13], [400, 9], [548, 9], [566, 19], [694, 19], [712, 11], [752, 12], [770, 17], [868, 11], [880, 9], [960, 10], [974, 18], [1050, 13], [1070, 9], [1225, 9]],
    text: { intro: [-9, 48], k1: [78, 160], k2: [176, 292], k3: [330, 386], k4: [758, 868], k5: [974, 1052] },
    go: { grafik: 126, web: 212, foto: 350, projekte: 588, social: 820, rund: 1008, kontakt: 1225 },
    flash: 362, lime: 1220, tint: [1200, 1222], end: 1221, rail: [0, 0], marks: [],
    up: [[-1, .12], [440, .12], [560, .38], [9e3, .38]]
  }
};
/* дорога в метрах: точка схода, угол зрения и высота камеры сняты со столбиков у обочины; Z щита = z + (at - q) * v */
const ROAD = {
  d: { cx: .482, cy: .463, fx: 1.072, fy: 1.906, hc: 1.667, x: 4.5, w: 7.6, yb: 1.2, h: 5.7, yaw: .19, leg: [.22, .8, 0], v: .5, z: 24, stop: 29.5, far: 47, name: [40, 20], at: [592, 630, 668], from: 549, lane: [-4.8, 3.8], car: [.5, .705, .135, .2] },
  m: { cx: .48, cy: .56, fx: 2.1, fy: 1.181, hc: 1.6, x: -2.85, w: 5.7, yb: 3.9, h: 4.275, yaw: 0, leg: [-.47, 1.32, 1], v: .62, z: 18, stop: 19.5, far: 43, name: [34, 13], at: [602, 643, 684], from: 566, lane: [-4.8, 2.9], car: [.5, .735, .262, .14] }
};
let C = SC.d, N = C.n, S = null, LEN = 1;
function scene(tall) { // кадр -> пиксели прокрутки
  C = tall ? SC.m : SC.d; N = C.n; S = new Float32Array(N);
  for (let i = 1, k = 0; i < N; i++) { while (k < C.pace.length - 2 && i > C.pace[k + 1][0]) k++; const [a, u] = C.pace[k], [b, v] = C.pace[k + 1]; S[i] = S[i - 1] + lerp(u, v, clamp((i - .5 - a) / (b - a))); }
  LEN = S[N - 1] + HOLD;
}
const along = (T, q) => { let k = 0; while (k < T.length - 2 && q > T[k + 1][0]) k++; return lerp(T[k][1], T[k + 1][1], ss(T[k][0], T[k + 1][0], q)); };
const cross = (q, A, B) => { let k = 0; while (k < 6 && q >= A.st[k + 1]) k++; return lerp(B.st[k], B.st[k + 1], clamp((q - A.st[k]) / (A.st[k + 1] - A.st[k]))); }; // то же место в другом наборе
const toQ = s => { let a = 0, b = N - 1; if (s >= S[b]) return b; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } return a + clamp((s - S[a]) / (S[b] - S[a])); };
const toS = q => { const i = Math.floor(clamp(q, 0, N - 1)); return i >= N - 1 ? S[N - 1] + HOLD * .5 : lerp(S[i], S[i + 1], q - i); };

const grab = async u => { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return r; } catch (e) { if (k > 2) throw e; await new Promise(ok => setTimeout(ok, 250 << k)); } } };
const section = $('cine'), stage = $('stage'), cv = $('gl'), first = $('first');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = Math.min(screen.width, screen.height) < 820 || innerWidth < 821;
const SIZE = { d: [1920, 1080], s: [1280, 720], m: [864, 1536] };
const G = { W: 0, H: 0, d: 1, k: 1, tall: false, key: '', touch: matchMedia('(pointer: coarse)').matches };

/* ---------- где лежит кадр: всегда во весь экран ---------- */
const R = { x: 0, y: 0, w: 1, h: 1 };
const px = u => R.x + u * R.w, py = v => R.y + v * R.h;
function fit(q, dx, dy) { // dx, dy: -1..1, сдвиг за мышью в пределах запаса по краям
  const { W, H } = G, [fw, fh] = SIZE[G.key], A = fw / fh, w = Math.max(W, H * A) * (G.tall ? 1 : 1.022), h = w / A, my = Math.min(9, h - H);
  R.w = w; R.h = h; R.x = clamp((W - w) / 2 + dx * 15, W - w, 0); R.y = clamp((H - h) * along(C.up, q) + dy * my, H - h, 0);
}

/* ---------- WebGL ---------- */
const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
const VS = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB, uS, uV0, uV1, uV2;
uniform vec4 uRect, uC0, uC1, uC2, uCam, uCar; uniform vec3 uStrip, uLane, uLeg, uO, uK; uniform vec2 uRes, uTx; uniform mat3 uH0, uH1, uH2, uR0, uR1, uR2;
uniform float uD, uMix, uSk, uShp, uBl, uSeed, uEnd, uBorn, uLime, uAsp, uFoot;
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
float in1(float s, float e){ return smoothstep(-e, e, s) * smoothstep(-e, e, 1. - s); }
/* щит: светящийся экран в тёмном корпусе на двух стойках; освещает всё вокруг и отражается в мокром асфальте. c0 - кадр фильма: его яркость
   говорит, как сильно место отражает свет, поэтому два щита рядом не раскаляют друг друга */
vec3 board(vec3 c, inout vec3 c0, vec2 q, mat3 H, mat3 M, sampler2D t, vec4 k, float a, float dark){
  if (dark < .004) return c;
  vec3 tone = textureLod(t, vec2(.5) * k.zw + k.xy, 8.).rgb, h = H * vec3(q, 1.), g = M * vec3(q, 1.), W = vec3(.3, .55, .15);
  tone *= a * .46 / (.18 + dot(tone, W)); float lum = min(dot(c0, W), .32);
  float car = length(max(abs(q - uCar.xy) / uCar.zw - .72, 0.)); car = smoothstep(.12, .42, car);
  float dz = q.y - uCam.y;
  if (g.z > 0. && dz > .004) { // отражение: щит, перевёрнутый через плоскость дороги, размазан вдоль взгляда
    float Z = uLane.z * uCam.w / dz, X = (q.x - uCam.x) * Z / uCam.z, road = smoothstep(uLane.x - .5, uLane.x + .2, X) * smoothstep(uLane.y + .35, uLane.y - .25, X) * smoothstep(.004, .05, dz);
    vec2 s = g.xy / g.z; float side = in1(s.x, .1 + max(0., .5 - s.y) * .12);
    vec3 im = textureLod(t, vec2(clamp(s.x, .02, .98), clamp(1. - abs(1. - s.y) * .8, .04, .96)) * k.zw + k.xy, 4.2).rgb; im *= a / (.62 + .75 * dot(im, W));
    c += im * side * exp(-max(0., -s.y) * 1.1) * exp(-max(0., s.y - 1.) * .9) * road * mix(.1, 1., car) * (.10 + lum * 1.05);
  }
  if (h.z > 0.) {
    vec2 s = h.xy / h.z, e = fwidth(s) * .75 + 1e-5, d = max(abs(s - .5) - .5, 0.) * vec2(uAsp, 1.); float r = length(d);
    c += (tone * lum * 1.7 * exp(-r * 1.5) + tone * .055 * exp(-r * 3.) + tone * .07 * exp(-r * 11.)) * mix(.35, 1., car);
    float leg = min(abs(s.x - uLeg.x), abs(s.x - uLeg.y)), from = mix(1., .5, uLeg.z);
    leg = (1. - smoothstep(.011, .011 + e.x * 2., leg)) * step(from, s.y) * (1. - smoothstep(uFoot, uFoot + e.y, s.y));
    if (uLeg.z > .5) leg = max(leg, step(uLeg.x, s.x) * step(s.x, uLeg.y) * in1((s.y - .5) / .05, e.y / .05));   // портал: балка от стойки до стойки
    c = mix(c, vec3(.010, .012, .015) + tone * .06, leg * dark * mix(.0, 1., car));
    vec2 b = (s - .5) / vec2(1.036, 1.05) + .5;
    float body = in1(b.x, e.x) * in1(b.y, e.y) * dark; c = mix(c, vec3(.012, .013, .016), body); c0 = mix(c0, vec3(.012), max(body, leg * dark));
    c = mix(c, texture(t, clamp(s, .002, .998) * k.zw + k.xy).rgb * .97, in1(s.x, e.x) * in1(s.y, e.y) * a);
  }
  return c;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uD - gl_FragCoord.y) / uD, q = (p - uRect.xy) / uRect.zw, z = clamp(q, 0., 1.);
  vec3 c = pic(z);
  if (uBl > .01) { // быстрая прокрутка: края тянутся от центра, как на скорости
    vec2 d = (z - vec2(.5, .47)); float r = smoothstep(.08, .62, length(d * vec2(1., .75))) * uBl * .11; c *= .2;
    for (int i = 1; i < 5; i++) c += film(uA, z - d * r * float(i) * .25) * .2;
  } else if (uShp > .01) {
    vec3 n = pic(z + vec2(uTx.x, 0.)) + pic(z - vec2(uTx.x, 0.)) + pic(z + vec2(0., uTx.y)) + pic(z - vec2(0., uTx.y));
    c = clamp(c + (c - n * .25) * uShp, 0., 1.);
  }
  if (uSk > .001) c = mix(c, texture(uS, z).rgb, uSk);
  if (uK.x > 0.) { vec3 c0 = c; c = board(c, c0, q, uH0, uR0, uV0, uC0, uO.x, uK.x); c = board(c, c0, q, uH1, uR1, uV1, uC1, uO.y, uK.y); c = board(c, c0, q, uH2, uR2, uV2, uC2, uO.z, uK.z); }
  vec3 L = vec3(.8431, .9765, .0314);
  if (uLime > .001) c = mix(c, L, uLime * smoothstep(.55, .16, distance(c, L)));   // к концу лайм кадра становится точным лаймом страницы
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
function tex(src, t, mip) {
  t = t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
if (gl) {
  SP = prog(VS, FS); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const c = document.createElement('canvas'); c.width = c.height = 2; blank = tex(c); gl.useProgram(SP.p); ['uA', 'uB', 'uS', 'uV0', 'uV1', 'uV2'].forEach((n, i) => gl.uniform1i(SP.u[n], i));
}

/* ---------- щиты с проектами ---------- */
const VID = ['innova', 'allerhand', 'befamed'].map(n => {
  const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.className = 'src'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;z-index:0;pointer-events:none'; stage.append(v);
  const o = { v, t: null, w: 4, h: 3, fresh: false, on: false, load() { if (!v.src) { v.src = 'assets/video/case-' + n + '.mp4'; v.preload = 'auto'; } } };
  if (gl) { const im = new Image(); im.onload = () => { if (!o.t) { o.t = tex(im, null, true); o.w = im.naturalWidth; o.h = im.naturalHeight; tick(); } }; im.src = 'assets/video/case-' + n + '.jpg'; }
  if (v.requestVideoFrameCallback) { const cb = () => { o.fresh = true; if (o.on) tick(); v.requestVideoFrameCallback(cb); }; v.requestVideoFrameCallback(cb); } else v.addEventListener('timeupdate', () => { o.fresh = true; });
  return o;
});
function inv(q) { // выпуклый четырёхугольник -> единичный квадрат (матрица по столбцам)
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q, a1 = x1 - x2, a2 = x3 - x2, b1 = y1 - y2, b2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, D = a1 * b2 - a2 * b1;
  const g = (sx * b2 - a2 * sy) / D, h = (a1 * sy - sx * b1) / D, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, f = y0;
  const m = [e - f * h, f * g - d, d * h - e * g, c * h - b, a - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d], k = 4 / (m[2] * (x0 + x1 + x2 + x3) + m[5] * (y0 + y1 + y2 + y3) + 4 * m[8]); return m.map(v => v * k);
}
const stopZ = D => G.tall ? D.stop : Math.max(D.stop, (D.x + D.w) * D.fx * 1.03 / Math.max(.3, (G.W - R.x) / R.w - .012 - D.cx));     // дальше этого места картинка сама не едет: щит ещё виден целиком
const caps = [...document.querySelectorAll('.pc')], O = [0, 0, 0], K = [0, 0, 0];
const lamp = k => k <= 0 ? 0 : reduce ? ss(0, 1, k) : k < .16 ? k * 4 : k < .3 ? .12 : k < .5 ? .75 : k < .62 ? .3 : 1; // лампы щита загораются с миганием
function boards(q, live) {
  const D = ROAD[G.tall ? 'm' : 'd'], used = [0, 0, 0]; let n = 0; O.fill(0); K.fill(0);
  for (let i = 2; i >= 0; i--) {
    const Z = D.z + (D.at[i] - q) * D.v, near = ss(3.4, 5.4, Z), a = lamp(Math.min((D.far - Z) / 5, (q - D.from) / 9)) * near, body = ss(D.far + 16, D.far + 10, Z) * ss(D.from - 1, D.from + 4, q) * near; on(caps[i], q > D.from && Z < Math.max(D.name[0], stopZ(D) + 3) && Z > D.name[1] && !(i && D.z + (D.at[i - 1] - q) * D.v > D.name[1]));   // пока читают один проект, подпись следующего ждёт
   
    if (body < .004) continue; const o = VID[i]; used[i] = 1; o.load(); if (!live || !o.t) continue;
    const s = Math.sin(D.yaw) * D.w / 2, c = Math.cos(D.yaw) * D.w / 2, X = D.x + D.w / 2, P = (x, y, z) => [D.cx + x * D.fx / z, D.cy + (D.hc - y) * D.fy / z], z0 = Z + s, z1 = Math.max(1, Z - s), t = D.yb + D.h;
    gl.activeTexture(gl.TEXTURE3 + n); if (o.fresh && o.v.readyState > 1) { tex(o.v, o.t, true); o.w = o.v.videoWidth; o.h = o.v.videoHeight; o.fresh = false; } else gl.bindTexture(gl.TEXTURE_2D, o.t);
    const A = D.w / D.h, V = o.w / o.h, sx = V > A ? A / V : 1, sy = V > A ? 1 : V / A;
    gl.uniformMatrix3fv(SP.u['uH' + n], false, inv([...P(X - c, t, z0), ...P(X + c, t, z1), ...P(X + c, D.yb, z1), ...P(X - c, D.yb, z0)]));
    gl.uniformMatrix3fv(SP.u['uR' + n], false, inv([...P(X - c, -t, z0), ...P(X + c, -t, z1), ...P(X + c, -D.yb, z1), ...P(X - c, -D.yb, z0)]));
    gl.uniform4f(SP.u['uC' + n], (1 - sx) / 2, (1 - sy) * .3, sx, sy); K[n] = body; O[n++] = a;
  }
  if (live && n) { gl.uniform4f(SP.u.uCam, D.cx, D.cy, D.fx, D.fy); gl.uniform4f(SP.u.uCar, ...D.car); gl.uniform3f(SP.u.uLane, D.lane[0], D.lane[1], D.hc); gl.uniform1f(SP.u.uAsp, D.w / D.h); gl.uniform1f(SP.u.uFoot, 1 + D.yb / D.h); gl.uniform3f(SP.u.uLeg, ...D.leg); }
  VID.forEach((o, i) => { const p = !!used[i] && !reduce && live; if (o.on !== p) { o.on = p; if (p) o.v.play().catch(() => { o.on = false; }); else o.v.pause(); } });
}

/* ---------- фильм и кадры станций ---------- */
let film = null, filmKey = '', filmOn = false, shown = null, INDEX = null, MARKS = {};
const stills = {}, loading = new Set(), rest = {};
const stillName = k => (G.tall ? 'p' : 'k') + k;
function still(k) {
  const n = stillName(k); if (stills[n]) return stills[n].p; const o = stills[n] = { t: null };
  o.p = grab('assets/still/' + n + '.webp').then(r => r.blob()).then(b => createImageBitmap(b)).then(im => { o.t = tex(im); im.close(); tick(); }).catch(() => { delete stills[n]; }); return o.p;
}
const stillT = k => { const s = stills[stillName(k)]; return s && s.t; };
const nearest = q => { let k = 0; while (k < 7 && q > (C.st[k] + C.st[k + 1]) / 2) k++; return k; };
// без фильма картинка стоит на станции; на дороге щитов три, поэтому там три стоянки, по одной у каждого проекта
const stand = (k, q) => { if (k !== 4) return C.st[k]; const D = ROAD[G.tall ? 'm' : 'd'], z = (Math.max(stopZ(D), D.name[1] + 4) - D.z) / D.v; let i = 0; while (i < 2 && q > (D.at[i] + D.at[i + 1]) / 2 - z) i++; return D.at[i] - z; };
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
const P = { a: null, b: null, mix: 0, sk: 0, s: null, shp: 0, busy: false, at: -1 }; let hold = 0; // hold: снимок станции плавно уступает фильму
function pick(v, dt) {
  const o = P; o.a = o.b = o.s = null; o.mix = o.sk = o.shp = 0; o.busy = false; o.at = -1; let slot = null; const av = Math.abs(v);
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
  else { // фильма ещё нет: кадры станций сменяют друг друга; тексты держатся за кадр, который виден
    const k = nearest(q); still(k); if (k < 7) still(k + 1); const t = stillT(k), s = t || G.sk || stillT(0); o.a = blank; o.s = s; o.sk = s ? 1 : 0; o.at = t ? stand(k, q) : -1; G.sk = s; shown = null;
  }
  return o;
}

/* ---------- элементы поверх ---------- */
const E = {}; ['intro', 'idle', 'k1', 'k2', 'k3', 'k4', 'k5', 'hint', 'flash', 'cut', 'rail', 'end', 'finder', 'sign', 'pins', 'next'].forEach(k => E[k] = $(k)); E.endtext = document.querySelector('.endtext');
const rails = [...E.rail.querySelectorAll('a')];
const on = (el, v) => { v = !!v; if (el._on !== v) { el._on = v; el.classList.toggle('on', v); } };
const op = (el, v) => { v = clamp(v); const t = v.toFixed(3); if (el._o !== t) { el._o = t; el.style.opacity = t; el.style.visibility = v > .003 ? 'visible' : 'hidden'; } };
const tr = (el, t) => { if (el._t !== t) { el._t = t; el.style.transform = t; } };
const row = (T, q, n) => { const m = T.q.length / n - 1, i = clamp(q - T.f, 0, m), a = Math.floor(i), b = Math.min(a + 1, m), t = i - a, r = []; for (let k = 0; k < n; k++) r.push(lerp(T.q[a * n + k], T.q[b * n + k], t)); return r; };
const MON = [['intro', 46], ['k1', 104], ['k2', 200], ['k3', 306]];      // блок и кадр, на котором он набран в натуральный размер
function monitor(q) { // блоки держатся за нижнюю кромку экрана монитора и растут вместе с ним
  for (const [id, ref] of MON) {
    const el = E[id], [a, b] = C.text[id], near = q > a - 4 && q < b + 16; if (!near) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; continue; }
    const [x0, y0, x1, y1] = row(MARKS.d.mon, q, 4), w = (x1 - x0) * R.w, s = w / el._m, r = Math.atan2((y1 - y0) * R.h, w);
    if (el.style.visibility !== 'visible') el.style.visibility = 'visible'; tr(el, 'translate(' + px(x0).toFixed(2) + 'px,' + (py(y0) - el._h).toFixed(2) + 'px) rotate(' + r.toFixed(5) + 'rad) scale(' + s.toFixed(4) + ')');
  }
}
const FIND = { d: [.185, .262, .905, .795, 292, 331], m: [.115, .66, .885, .862, 338, 378] };
let pins = [];
function overlays(q) {
  const T = MARKS[G.tall ? 'm' : 'd'], f = FIND[G.tall ? 'm' : 'd'];
  if (T && T.gate) { // вывеска над воротами: зажигается, когда ворота пошли вверх
    const g = T.gate, k = q - g.f, w = E.sign, end = g.f + g.q.length / 3 - 1, a = lamp((q - (G.tall ? 1022 : 1014)) / 9) * (1 - ss(end - 22, end - 6, q)); op(w, k < 0 ? 0 : a);
    if (k >= 0 && a > 0) { const [x0, y, x1] = row(g, q, 3), gw = (x1 - x0) * R.w; tr(w, 'translate(' + (px((x0 + x1) / 2) - 150).toFixed(2) + 'px,' + (py(y) - gw * .16 - w._h).toFixed(2) + 'px) scale(' + (gw * .62 / 300).toFixed(4) + ')'); }
  }
  if (G.tall && T && T.mon) { const a = ss(4, 26, q) * (1 - ss(T.mon.f + T.mon.q.length / 4 - 12, T.mon.f + T.mon.q.length / 4 - 2, q)); op(E.idle, a * .92); if (a > 0) { const [x0, y, x1] = row(T.mon, q, 4), w = (x1 - x0) * R.w; tr(E.idle, 'translate(' + px(lerp(x0, x1, .27)).toFixed(2) + 'px,' + (py(y) - w * .39).toFixed(2) + 'px) scale(' + (w * .46 / 200).toFixed(4) + ')'); } } else op(E.idle, 0);
  const v = ss(f[4], f[4] + 8, q) * (1 - ss(f[5] - 8, f[5], q)); op(E.finder, v); if (v > 0) { const e = 1 + (1 - ss(f[4], f[4] + 18, q)) * .09, cx = px((f[0] + f[2]) / 2), cy = py((f[1] + f[3]) / 2), w = (f[2] - f[0]) * R.w * e, h = (f[3] - f[1]) * R.h * e; E.finder.style.width = w.toFixed(1) + 'px'; E.finder.style.height = h.toFixed(1) + 'px'; tr(E.finder, 'translate(' + (cx - w / 2).toFixed(1) + 'px,' + (cy - h / 2).toFixed(1) + 'px)'); }
  let edge = null; // подпись не ложится на текст «Soziale Netzwerke»: сначала укорачивается выноска, не помогло - подписи нет
  for (const p of pins) {
    let a = p.tall === G.tall ? ss(p.on, p.on + 8, q) * (1 - ss(p.off - 9, p.off, q)) : 0; if (a <= 0) { op(p.el, 0); continue; }
    if (!edge) edge = { r: E.k4.offsetLeft + E.k4.offsetWidth + 14, b: E.k4.offsetTop + E.k4.offsetHeight + 8 };
    const [x, y] = row(p, q, 2), X = px(x), Y = py(y), w = p.w || (p.w = p.s.offsetWidth / 2), lh = p.lh || (p.lh = p.s.offsetHeight), d = clamp(X, w + 10, G.W - w - 10) - X; let h = p.up * G.H;
    if (X + d - w < edge.r && Y - h - lh < edge.b) { h = Y - lh - edge.b; if (h < 9) { op(p.el, 0); continue; } }
    h *= ss(p.on, p.on + 14, q); op(p.el, a); tr(p.el, 'translate(' + X.toFixed(1) + 'px,' + (Y - h).toFixed(1) + 'px)'); p.i.style.height = h.toFixed(1) + 'px'; p.b.style.top = (h - 3.5).toFixed(1) + 'px'; if (p.d !== d) { p.d = d; p.s.style.marginLeft = d.toFixed(1) + 'px'; }
  }
}
function makePins() {
  pins = []; E.pins.replaceChildren(); for (const key of ['d', 'm']) for (const p of (MARKS[key] || {}).pins || []) { const el = document.createElement('div'); el.className = 'pin'; el.innerHTML = '<i></i><b></b><span></span>'; el.lastChild.textContent = p.n; E.pins.append(el); pins.push({ ...p, tall: key === 'm', el, i: el.children[0], b: el.children[1], s: el.children[2] }); }
}
function layout() {
  G.W = innerWidth; G.H = stage.clientHeight; G.tall = G.W / G.H < 1; G.k = G.tall ? .8 : 1; G.key = G.tall ? 'm' : lite ? 's' : 'd'; root.classList.toggle('tall', G.tall); scene(G.tall);
  const { W, H } = G; G.d = Math.min(devicePixelRatio || 1, G.tall ? 2 : 1.75, Math.sqrt(5.6e6 / (W * H)));
  section.style.height = (CSS.supports('height', '100lvh') ? 'calc(100lvh + ' : 'calc(100vh + ') + LEN * G.k + 'px)';
  if (gl && !G.lost) { cv.width = Math.round(W * G.d); cv.height = Math.round(H * G.d); gl.viewport(0, 0, cv.width, cv.height); }
  fit(0, 0, 0); Object.assign(first.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px', maxWidth: 'none' });
  measure(); openFilm();
}
function measure() {
  E.sign._h = E.sign.offsetHeight; for (const p of pins) p.w = p.lh = 0; for (const [id, ref] of MON) { const el = E[id]; if (G.tall) { el.style.transform = el.style.visibility = ''; el._t = null; el.style.removeProperty('--m'); continue; } if (!MARKS.d) continue; const [x0, , x1] = row(MARKS.d.mon, ref, 4); el._m = (x1 - x0) * R.w; el.style.setProperty('--m', el._m.toFixed(1) + 'px'); el._h = el.offsetHeight; }
}
function flash() { if (!reduce) E.flash.animate([{ opacity: 0 }, { opacity: .92, offset: .12 }, { opacity: .42, offset: .34 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }); }

/* ---------- кадр ---------- */
let target = 0, smooth = 0, base = 0, prevB = 0, q = 0, drift = 0, vel = 0, end = 0, raf = 0, last = 0, t0 = 0, ready = false, seen = true, mx = 0, my = 0, tmx = 0, tmy = 0;
function render(now, dt) {
  const live = gl && !G.lost, sp = clamp((Math.abs(vel) - 45) / 170), sh = sp * .2; let busy = false, at = q;
  fit(q, G.tall ? 0 : clamp(-mx * 2 + Math.sin(now * .071) * sh, -1, 1), G.tall ? 0 : clamp(-my * 2 + Math.sin(now * .093 + 1) * sh, -1, 1));
  if (live) {
    const u = SP.u; gl.useProgram(SP.p); const p = pick(vel, dt); busy = p.busy; if (p.at >= 0) at = p.at; boards(at, true);
    [p.a || blank, p.b || p.a || blank, p.s || blank].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
    const [fw, fh] = SIZE[G.key], hs = INDEX && INDEX[G.key] ? INDEX[G.key].hs : 0;
    gl.uniform4f(u.uRect, R.x, R.y, R.w, R.h); gl.uniform2f(u.uRes, G.W, G.H); gl.uniform1f(u.uD, G.d); gl.uniform2f(u.uTx, 1 / fw, 1 / fh); gl.uniform3f(u.uStrip, fh / (fh + hs), hs / (fh + hs), .12);
    gl.uniform1f(u.uMix, p.mix); gl.uniform1f(u.uSk, p.sk); gl.uniform1f(u.uShp, p.shp); gl.uniform1f(u.uBl, p.sk ? 0 : sp); gl.uniform1f(u.uSeed, reduce ? 0 : now % 97); gl.uniform3f(u.uO, ...O); gl.uniform3f(u.uK, ...K);
    const born = reduce ? 1 : ss(0, 1100, now - t0), fin = base >= N - 1.5 ? 1 : 0; end += (fin - end) * (1 - Math.exp(-dt / 90)); if (Math.abs(fin - end) < .01) end = fin; else busy = true; if (born < 1) busy = true;
    gl.uniform1f(u.uBorn, born); gl.uniform1f(u.uLime, ss(C.tint[0], C.tint[1], q)); gl.uniform1f(u.uEnd, end); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  } else { const k = nearest(q); at = stand(k, q); boards(at, false); if (G.st !== k + '' + G.tall) { G.st = k + '' + G.tall; first.src = 'assets/still/' + stillName(k) + '.webp'; if (first.previousElementSibling) first.previousElementSibling.remove(); } fit(at, 0, 0); Object.assign(first.style, { left: R.x + 'px', top: R.y + 'px', width: R.w + 'px', height: R.h + 'px' }); }
  const b = at === q ? base : at; let top = false; for (const id in C.text) { const v = b > C.text[id][0] && b < C.text[id][1]; on(E[id], v); if (v) top = true; }
  if (!G.tall && MARKS.d) monitor(at); overlays(at); root.classList.toggle('read', top);
  const w = reduce || !live ? at : base; on(E.endtext, w > C.end); on(E.next, w > C.end); E.end.style.visibility = w > C.end ? 'visible' : 'hidden'; root.classList.toggle('lime', (reduce || !live ? at : q) > C.lime); root.classList.toggle('alley', q > 548 && q < (G.tall ? 706 : 690));
  if (prevB < C.flash && base >= C.flash && base - prevB < 60) flash();
  op(E.hint, 1 - ss(2, 14, base)); on(E.rail, base > C.rail[0] && base < C.rail[1]); let st = -1; while (st < 5 && base >= C.marks[st + 1]) st++; rails.forEach((r, i) => on(r, i === st));
  prevB = base; return busy;
}
const dist = () => clamp(-section.getBoundingClientRect().top, 0, section.offsetHeight - stage.clientHeight) / G.k;
// пока на экране текст или щит, картинка сама не уезжает дальше его конца: иначе она наедет на то, что человек читает
const calm = b => { let m = 1e9; for (const id in C.text) if (b > C.text[id][0] && b < C.text[id][1]) m = Math.min(m, C.text[id][1] - 2); const D = ROAD[G.tall ? 'm' : 'd']; for (const a of D.at) { const z = a - (stopZ(D) - D.z) / D.v; if (b > z - 30 && b < z) m = Math.min(m, z); } return m; };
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
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== G.W || stage.clientHeight !== G.H) { const at = base, was = C; layout(); if (gl && !stills[stillName(0)]) still(0); jump(was === C ? at : cross(at, was, C)); } tick(); }, 90); });
addEventListener('pointermove', e => { if (e.pointerType === 'touch' || reduce) return; tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; tick(); }, { passive: true });
const hush = () => VID.forEach(o => { o.on = false; o.v.pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); else { last = performance.now(); tick(); } });
addEventListener('pageshow', e => { if (e.persisted) { last = performance.now(); smooth = dist(); base = prevB = q = toQ(smooth); drift = 0; tick(); } });
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { last = performance.now(); tick(); } else hush(); }).observe(stage);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-q],[data-go]'); if (!a) return;
  e.preventDefault(); menu(false); go(a.dataset.go ? place(a.dataset.go) : +a.dataset.q); const h = document.querySelector(a.getAttribute('href')); if (h && h.tabIndex === -1) setTimeout(() => h.focus({ preventScroll: true }), 520);
});
const burger = $('burger'), menu = v => { root.classList.toggle('menu', v); burger.setAttribute('aria-expanded', v); }; burger.addEventListener('click', () => menu(!root.classList.contains('menu')));
addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); burger.focus(); } });
function jump(f) { const s = toS(f); scrollTo({ top: section.offsetTop + s * G.k, behavior: 'instant' }); target = smooth = s; base = prevB = q = clamp(f, 0, N - 1); drift = vel = 0; end = base >= N - 1.5 ? 1 : 0; feed(); tick(); }
const place = k => { const D = ROAD[G.tall ? 'm' : 'd']; return k === 'projekte' ? D.at[0] - (stopZ(D) + 2.5 - D.z) / D.v : C.go[k]; };
function go(f) {
  if (Math.abs(f - base) < 60) { scrollTo({ top: section.offsetTop + toS(f) * G.k, behavior: reduce ? 'auto' : 'smooth' }); return; }
  E.cut.style.background = f > C.lime ? '#D7F908' : '#0B0C0C'; E.cut.style.opacity = '1';
  setTimeout(async () => { jump(f); const t = performance.now(); while (filmOn && !film.get(Math.round(q), 3) && performance.now() - t < 1600) await new Promise(r => setTimeout(r, 40)); tick(); setTimeout(() => { E.cut.style.opacity = '0'; }, 70); }, 200);
}
// телефон может отобрать WebGL у вкладки в фоне: показываем кадры станций картинками, вернулся - перезагружаем на том же месте
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.lost = true; filmOn = false; root.classList.remove('live'); tick(); });
cv.addEventListener('webglcontextrestored', () => location.reload());
window.V21 = { jump, go, toS, place, stop: () => stopZ(ROAD[G.tall ? 'm' : 'd']), ready: false, get len() { return LEN * G.k; }, get n() { return N; }, get road() { return ROAD[G.tall ? 'm' : 'd']; }, tick, set film(v) { filmOn = v; }, hold(v) { drift = v; }, get q() { return q; }, get info() { return { film: filmOn, key: filmKey, decoded: film && film.st.decoded, upMs: film && +(film.st.up / Math.max(1, film.st.decoded)).toFixed(2), mb: film && +(film.st.bytes / 1e6).toFixed(1), shown: shown && shown.f, q: +q.toFixed(2), base: +base.toFixed(2), drift: +drift.toFixed(2), d: G.d, tall: G.tall, rect: [R.x, R.y, R.w, R.h].map(Math.round) }; } };

/* ---------- старт ---------- */
(async function () {
  layout(); const marks = grab('assets/film/marks.json').then(r => r.json()).then(m => { MARKS = m; makePins(); });
  if (!gl) { root.classList.add('flat'); document.querySelectorAll('.pc img').forEach(i => { i.src = i.dataset.src; }); await marks.catch(() => {}); measure(); ready = true; V21.ready = true; tick(); return; }
  await Promise.all([still(0), marks.catch(() => {}), document.fonts.ready.catch(() => {})]); measure();
  ready = true; last = t0 = performance.now(); smooth = target = dist(); base = prevB = q = toQ(smooth); render(last, 16); root.classList.add('live'); V21.ready = true; tick();
  INDEX = await grab('assets/film/index.json').then(r => r.json()); openFilm(); tick();
  const at = new URLSearchParams(location.search).get('q'); if (at) setTimeout(jump, 200, +at); // ссылка сразу на место: ?q=800
  // ролики прогреваются по одному, пока страница стоит: первый запуск видео стоит 100 мс и не должен попасть в прокрутку
  (function warm(i) { const o = VID[i]; if (!o || reduce) return; if (smooth !== target || loading.size) return setTimeout(warm, 500, i); o.load(); o.v.play().then(() => setTimeout(() => { if (!o.on) o.v.pause(); warm(i + 1); }, 160)).catch(() => warm(i + 1)); })(0);
})().catch(e => { console.error(e); });
})();
