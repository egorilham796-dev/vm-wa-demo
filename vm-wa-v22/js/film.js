/* Плеер фильма: кадры H.264 декодирует WebCodecs, каждый кадр сразу уходит в текстуру WebGL, поэтому прокрутка листает фильм
   в обе стороны без перемотки <video>. Группа = 6 кадров (ключевой + 5), декодируется целиком; при быстрой прокрутке берутся
   только ключевые. Под картинкой в кадре лежит карта движения (set.hs строк) - по ней шейдер достраивает промежуточные кадры. */
'use strict';
window.makeFilm = function (gl, set, opt) {
  const segs = set.segs, gops = [], gopOf = [], CW = set.w, CH = set.h + set.hs; let total = 0;
  segs.forEach((sg, si) => {
    let off = sg.off; sg.at = sg.sizes.map(z => { const r = off; off += z; return r; });
    for (let i = 0; i < sg.n; i += 6) { const g = { id: gops.length, si, i, n: Math.min(6, sg.n - i), f0: total + i }; gops.push(g); for (let j = 0; j < g.n; j++) gopOf.push(g); }
    total += sg.n;
  });
  const avcC = Uint8Array.from(atob(set.avcC), c => c.charCodeAt(0));
  const bufs = new Array(segs.length).fill(null), byF = new Map(), busy = new Set(), pool = [];
  let dec = null, want = [], fast = false, here = 0, fails = 0, dead = false;
  // тело ответа читаем кусками: 15 секунд тишины = обрыв, медленная, но живая связь не обрывается
  async function body(url) {
    const ac = new AbortController(); let t = 0; const alive = () => { clearTimeout(t); t = setTimeout(() => ac.abort(), 15000); }; alive();
    try {
      const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error(r.status); if (!r.body) return await r.arrayBuffer();
      const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); parts.push(value); n += value.length; }
      const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out.buffer;
    } finally { clearTimeout(t); }
  }
  const st = { decoded: 0, bytes: 0, up: 0 };
  for (let i = 0; i < opt.pool; i++) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    pool.push({ t, f: -1 });
  }
  function slotFor() {
    let best = null, far = -1;
    for (const s of pool) {
      if (s.f < 0) return s;
      const d = Math.abs(s.f - here) + (want.includes(gopOf[s.f]) ? -1e4 : 0);
      if (d > far || !best) { far = d; best = s; }
    }
    return best;
  }
  function onFrame(vf) {
    if (dead) { vf.close(); return; }
    const f = Math.round(vf.timestamp / 1000), s = byF.get(f) || slotFor(), t0 = performance.now();
    if (s.f >= 0) byF.delete(s.f);
    gl.bindTexture(gl.TEXTURE_2D, s.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vf);
    vf.close(); s.f = f; byF.set(f, s); st.decoded++; fails = 0; st.up += performance.now() - t0; opt.onframe(f);
  }
  function open() {
    dec = new VideoDecoder({ output: onFrame, error: e => { busy.clear(); if (dead) return; if (++fails < 4) open(); else { dead = true; opt.onfail(e); } } });
    dec.configure({ codec: set.codec, codedWidth: CW, codedHeight: CH, description: avcC, optimizeForLatency: true });
  }
  function decode(g, n) {
    const sg = segs[g.si], b = bufs[g.si]; busy.add(g.id);
    for (let j = 0; j < n; j++) dec.decode(new EncodedVideoChunk({ type: j ? 'delta' : 'key', timestamp: (g.f0 + j) * 1000, duration: 1000, data: new Uint8Array(b, sg.at[g.i + j], sg.sizes[g.i + j]) }));
    const d = dec, done = () => { if (d === dec) { busy.delete(g.id); pump(); } }; dec.flush().then(done, done);
  }
  const has = (g, n) => { for (let j = 0; j < n; j++) if (!byF.has(g.f0 + j)) return false; return true; };
  function pump() {
    if (dead || !dec || dec.state !== 'configured') return;
    for (const g of want) { if (busy.size >= 3) return; const n = fast ? 1 : g.n; if (busy.has(g.id) || !bufs[g.si] || has(g, n)) continue; decode(g, n); }
  }
  return {
    total, st, gopOf, count: segs.length,
    async start() {
      if (!('VideoDecoder' in window)) return false;
      try { const r = await VideoDecoder.isConfigSupported({ codec: set.codec, codedWidth: CW, codedHeight: CH, description: avcC }); if (!r.supported) return false; open(); return true; } catch (e) { return false; }
    },
    async load(si, url) {
      for (let k = 0; k < 3; k++) { try { const b = await body(url), sg = segs[si], z = sg.n - 1; if (dead) return true; if (b.byteLength < sg.at[z] + sg.sizes[z]) throw new Error('файл пришёл не целиком'); bufs[si] = b; st.bytes += b.byteLength; pump(); return true; } catch (e) { await new Promise(ok => setTimeout(ok, 500 << k)); } }
      return false;
    },
    // frames - список нужных кадров по важности; кадры превращаются в группы
    need(f, frames, quick) {
      here = f; fast = quick; const w = []; for (const x of frames) { const g = gopOf[Math.max(0, Math.min(total - 1, x))]; if (!w.includes(g)) w.push(g); }
      want = w.slice(0, Math.floor(opt.pool / 6) - 1); pump();   // просим не больше, чем помещается: иначе группы вытесняют друг друга и декодируются заново
    },
    get(f, near) { let s = byF.get(f); if (s) return s; for (let d = 1; d <= near; d++) { s = byF.get(f - d) || byF.get(f + d); if (s) return s; } return null; },
    loaded: si => !!bufs[si],
    close() { dead = true; try { dec && dec.close(); } catch (e) { /* уже закрыт */ } pool.forEach(s => gl.deleteTexture(s.t)); byF.clear(); bufs.fill(null); }
  };
};
