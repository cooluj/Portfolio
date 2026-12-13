/* Stage: a tiny deterministic runtime for portfolio films.
 *
 * A scene is an HTML page that loads this file, builds its pieces once, and defines
 * window.__render(t) which sets every visual state as a pure function of t (seconds).
 * scripts/film/render.mjs seeks frame by frame, screenshots and encodes.
 *
 * Nothing here reads the clock, uses CSS transitions or requestAnimationFrame.
 * Palette: background #0a0a0a, text #fafafa / #a1a1a1, one accent (ember #ff6b35).
 * Type: Schibsted Grotesk (display), IBM Plex Mono (labels).
 */
(function () {
  'use strict';

  // ---------- easing ----------
  const ease = {
    linear: (p) => p,
    cubicIn: (p) => p * p * p,
    cubicOut: (p) => 1 - Math.pow(1 - p, 3),
    cubicInOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
    expoIn: (p) => (p <= 0 ? 0 : Math.pow(2, 10 * p - 10)),
    expoOut: (p) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p)),
    expoInOut: (p) =>
      p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? Math.pow(2, 20 * p - 10) / 2 : (2 - Math.pow(2, -20 * p + 10)) / 2,
    sineInOut: (p) => -(Math.cos(Math.PI * p) - 1) / 2,
  };
  const getEase = (e) => (typeof e === 'function' ? e : ease[e || 'cubicInOut']);

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, p) => a + (b - a) * p;

  // Mixes numbers, arrays and plain objects. Object key `s` (a camera scale) mixes
  // geometrically so zooms feel even; everything else mixes linearly.
  function mix(a, b, p) {
    if (typeof a === 'number') return lerp(a, b, p);
    if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], p));
    if (a && typeof a === 'object') {
      const o = {};
      for (const key of Object.keys(a)) {
        o[key] = key === 's' && a.s > 0 && b.s > 0 ? Math.exp(lerp(Math.log(a.s), Math.log(b.s), p)) : mix(a[key], b[key], p);
      }
      return o;
    }
    return p < 1 ? a : b; // strings, booleans: step at the end
  }

  // Eased progress of t through [a, b], clamped to 0..1.
  function seg(t, a, b, e) {
    if (b <= a) return t >= b ? 1 : 0;
    return getEase(e || 'linear')(clamp((t - a) / (b - a)));
  }

  // Keyframes: k(t, [[time, value, ease?], ...]). The ease on a key shapes the move INTO it.
  function k(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    const last = keys[keys.length - 1];
    if (t >= last[0]) return last[1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0] = keys[i];
      const [t1, v1, e] = keys[i + 1];
      if (t >= t0 && t < t1) return mix(v0, v1, getEase(e)((t - t0) / (t1 - t0)));
    }
    return last[1];
  }

  // Sequencing: timeline([{ name, dur }, ...]) or timeline([['name', dur], ...]).
  function timeline(list, start = 0) {
    let at = start;
    const shots = list.map((s) => {
      const [name, dur] = Array.isArray(s) ? s : [s.name, s.dur];
      const o = { name, start: at, dur, end: at + dur };
      at += dur;
      return o;
    });
    const byName = Object.fromEntries(shots.map((s) => [s.name, s]));
    return {
      shots,
      total: at,
      get: (name) => byName[name],
      start: (name) => byName[name].start,
      end: (name) => byName[name].end,
      at(t) {
        const i = Math.max(0, shots.findIndex((s) => t < s.end));
        const s = shots[i === -1 ? shots.length - 1 : i];
        return { ...s, index: shots.indexOf(s), local: t - s.start, p: clamp((t - s.start) / s.dur) };
      },
    };
  }

  // ---------- DOM helpers ----------
  function el(tag, cls, parent, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    if (parent) parent.appendChild(n);
    return n;
  }
  const css = (n, o) => Object.assign(n.style, o);
  const px = (v) => `${v}px`;

  const STYLE = `
  :root { --bg:#0a0a0a; --fg:#fafafa; --dim:#a1a1a1; --ember:#ff6b35; --line:rgba(255,255,255,.10); }
  html,body { margin:0; background:var(--bg); overflow:hidden; }
  * { box-sizing:border-box; }
  #stage { position:relative; overflow:hidden; background:var(--bg); color:var(--fg);
    font-family:'Schibsted Grotesk', system-ui, sans-serif; -webkit-font-smoothing:antialiased; }
  .st-abs { position:absolute; left:0; top:0; }
  .st-browser { position:absolute; left:0; top:0; transform-origin:50% 50%; border-radius:14px;
    background:#121212; box-shadow:0 0 0 1px var(--line), 0 40px 90px -30px rgba(0,0,0,.9), 0 18px 40px -20px rgba(0,0,0,.8); overflow:hidden; }
  .st-chrome { position:relative; height:38px; background:#161616; border-bottom:1px solid var(--line); }
  .st-dots { position:absolute; left:16px; top:50%; transform:translateY(-50%); display:flex; gap:8px; }
  .st-dots i { width:11px; height:11px; border-radius:50%; background:#2e2e2e; box-shadow:inset 0 0 0 1px rgba(255,255,255,.06); display:block; }
  .st-url { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); height:24px; min-width:340px; padding:0 16px;
    border-radius:7px; background:#0d0d0d; box-shadow:inset 0 0 0 1px var(--line); display:flex; align-items:center; justify-content:center;
    font:400 13px/1 'IBM Plex Mono', ui-monospace, monospace; color:var(--dim); letter-spacing:.01em; white-space:nowrap; }
  .st-url b { font-weight:400; color:#d4d4d4; }
  .st-view { position:relative; overflow:hidden; background:#fff; }
  .st-shot { position:absolute; left:0; top:0; width:100%; height:100%; overflow:hidden; }
  .st-shot img { position:absolute; left:0; top:0; transform-origin:0 0; display:block; user-select:none; }
  .st-cursor { position:absolute; left:0; top:0; width:28px; height:28px; pointer-events:none; transform-origin:4px 3px; z-index:50;
    filter:drop-shadow(0 2px 4px rgba(0,0,0,.45)); }
  .st-ripple { position:absolute; left:0; top:0; width:56px; height:56px; margin:-28px 0 0 -28px; border-radius:50%;
    border:2px solid var(--ember); pointer-events:none; z-index:49; opacity:0; }
  .st-ripple.fill { border:0; background:rgba(255,107,53,.22); }
  .st-chapter { position:absolute; display:flex; align-items:baseline; gap:12px; overflow:hidden; height:24px; z-index:60;
    font:400 16px/24px 'IBM Plex Mono', ui-monospace, monospace; color:var(--dim); letter-spacing:.02em; white-space:nowrap; }
  .st-chapter span { display:inline-block; }
  .st-chapter .n { color:var(--ember); }
  .st-progress { position:absolute; left:0; bottom:0; height:2px; background:var(--ember); transform-origin:0 50%; z-index:61; }
  .st-progress-track { position:absolute; left:0; bottom:0; height:2px; width:100%; background:rgba(255,255,255,.06); z-index:60; }
  .st-title { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; z-index:40; pointer-events:none; }
  /* Masked lines keep room for descenders (g, y, p) inside the mask without changing the layout. */
  .st-line { overflow:hidden; display:block; padding:0 .08em .14em; margin-bottom:-.14em; }
  .st-line > span { display:inline-block; will-change:auto; }
  .st-t-big { font-weight:800; letter-spacing:-.045em; line-height:.98; color:var(--fg); }
  .st-t-sub { font-weight:500; letter-spacing:-.015em; color:var(--dim); margin-top:22px; line-height:1.2; }
  .st-t-mono { font-family:'IBM Plex Mono', ui-monospace, monospace; font-weight:400; color:var(--dim); margin-top:34px; letter-spacing:.02em; display:flex; align-items:center; gap:10px; }
  .st-t-mono i { margin-right:12px; vertical-align:middle; position:relative; top:-1px; width:7px; height:7px; border-radius:50%; background:var(--ember); display:inline-block; }
  .st-note { position:absolute; z-index:62; font:400 15px/1 'IBM Plex Mono', ui-monospace, monospace; color:var(--dim);
    padding:9px 13px; border-radius:8px; background:#111; box-shadow:0 0 0 1px var(--line); white-space:nowrap; display:flex; gap:8px; align-items:center; }
  .st-note i { width:6px; height:6px; border-radius:50%; background:var(--ember); display:inline-block; }
  `;

  function ensureFonts() {
    if (document.querySelector('link[data-stage-fonts]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.dataset.stageFonts = '1';
    l.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Schibsted+Grotesk:wght@400;500;600;700;800&display=block';
    document.head.appendChild(l);
  }

  // A 256 px tile of monochrome grain: each pixel black or white at 0 to 4.5% alpha (seeded LCG).
  function grainTile() {
    const n = 256;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d');
    const img = g.createImageData(n, n);
    let seed = 1234567;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < n * n; i++) {
      const r = (rnd() + rnd()) / 2 - 0.5; // triangular, -0.5..0.5
      const v = r > 0 ? 255 : 0;
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
      img.data[i * 4 + 3] = Math.round(Math.abs(r) * 2 * 0.045 * 255);
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  let stageEl = null;
  let W = 1440;
  let H = 900;

  function init(opts = {}) {
    W = opts.width || 1440;
    H = opts.height || 900;
    ensureFonts();
    const st = el('style', null, document.head);
    st.textContent = STYLE;
    stageEl = el('div', null, document.body);
    stageEl.id = 'stage';
    css(stageEl, { width: px(W), height: px(H) });
    // A very low, neutral vignette so the frame sits in space. No colour gradients.
    const vig = el('div', 'st-abs', stageEl);
    css(vig, { width: px(W), height: px(H), background: 'radial-gradient(120% 90% at 50% 42%, #141414 0%, #0a0a0a 62%)' });
    // Static monochrome grain over the vignette, so the 8-bit encode cannot band it into rings.
    // Seeded, baked once, never animated: every frame gets the same grain.
    const grain = el('div', 'st-abs', stageEl);
    css(grain, { width: px(W), height: px(H), backgroundImage: `url(${grainTile()})`, backgroundSize: '256px 256px', pointerEvents: 'none' });
    return stageEl;
  }

  // Waits for fonts and every <img> to decode. render.mjs also awaits window.__ready.
  async function ready() {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) => (img.complete ? img.decode().catch(() => {}) : new Promise((r) => { img.onload = () => img.decode().then(r, r); img.onerror = r; })))
    );
    await Promise.all([
      document.fonts.load("800 80px 'Schibsted Grotesk'"),
      document.fonts.load("500 30px 'Schibsted Grotesk'"),
      document.fonts.load("400 13px 'IBM Plex Mono'"),
      document.fonts.load("500 13px 'IBM Plex Mono'"),
    ]).catch(() => {});
  }

  // ---------- camera ----------
  // A camera looks at a page captured at `pageW` CSS px wide (1440 by default).
  // { cx, cy } is the page point at the centre of the view, s the zoom (1 = page fills the width).
  function makeCam(pageW, pageVH) {
    return {
      scroll: (y = 0, s = 1) => ({ cx: pageW / 2, cy: y + pageVH / 2 / s, s }),
      // Frames a rect { x, y, w, h } (page px) with breathing room `pad` (fraction), max zoom `max`.
      rect: (r, pad = 0.18, max = 2.6) => {
        const s = Math.min(pageW / (r.w * (1 + 2 * pad)), pageVH / (r.h * (1 + 2 * pad)), max);
        return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, s: Math.max(1, s) };
      },
      at: (cx, cy, s = 1) => ({ cx, cy, s }),
    };
  }
  const union = (...rs) => {
    const x = Math.min(...rs.map((r) => r.x));
    const y = Math.min(...rs.map((r) => r.y));
    const x2 = Math.max(...rs.map((r) => r.x + r.w));
    const y2 = Math.max(...rs.map((r) => r.y + r.h));
    return { x, y, w: x2 - x, h: y2 - y };
  };
  const center = (r, dx = 0.5, dy = 0.5) => [r.x + r.w * dx, r.y + r.h * dy];

  // ---------- browser frame ----------
  // browser({ x, y, w, pageW, pageVH, url, host }) -> frame with shots inside.
  function browser(opts = {}) {
    const pageW = opts.pageW || 1440;
    const pageVH = opts.pageVH || 900;
    const w = opts.w || 1180;
    const chromeH = 38;
    const vw = w;
    const vh = Math.round((w * pageVH) / pageW);
    const kk = vw / pageW; // page px -> view px at s = 1
    const root = el('div', 'st-browser', stageEl);
    css(root, { width: px(w), height: px(vh + chromeH) });
    const chrome = el('div', 'st-chrome', root);
    el('div', 'st-dots', chrome, '<i></i><i></i><i></i>');
    const url = el('div', 'st-url', chrome);
    const view = el('div', 'st-view', root);
    css(view, { width: px(vw), height: px(vh) });
    const host = opts.host || '';
    let lastUrl = null;

    const frame = {
      el: root,
      view,
      w,
      h: vh + chromeH,
      vw,
      vh,
      chromeH,
      cam: makeCam(pageW, pageVH),
      x: opts.x ?? (W - w) / 2,
      y: opts.y ?? (H - (vh + chromeH)) / 2,
      state: { dx: 0, dy: 0, scale: 1, rotX: 0, rotY: 0, opacity: 1 },
      setUrl(path) {
        if (path === lastUrl) return;
        lastUrl = path;
        url.innerHTML = `${host}<b>${(path || '/').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</b>`;
      },
      // Frame placement: dx/dy offset from its rest position, scale about its centre, a tilt, opacity.
      set(s = {}) {
        this.state = { ...this.state, ...s };
        const { dx, dy, scale, rotX, rotY, opacity } = this.state;
        css(root, {
          transform: `translate(${this.x + dx}px, ${this.y + dy}px) perspective(1800px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(${scale})`,
          opacity: String(opacity),
        });
      },
      // Adds an image shot. info: { file|src, w, h } (natural px); dsf: capture scale (2).
      shot(info, dsf = 2) {
        const wrap = el('div', 'st-shot', view);
        const img = el('img', null, wrap);
        img.decoding = 'sync';
        img.src = info.src || info.file;
        const natW = info.w;
        const natH = info.h;
        const pageH = natH / dsf;
        css(img, { width: px(vw), height: px((natH / natW) * vw) });
        const shot = {
          el: wrap,
          img,
          pageH,
          info,
          // Keeps the view inside the image.
          clamp(c) {
            const hw = pageW / 2 / c.s;
            const hh = pageVH / 2 / c.s;
            return { s: c.s, cx: clamp(c.cx, hw, pageW - hw), cy: clamp(c.cy, hh, Math.max(hh, pageH - hh)) };
          },
          // cam: { cx, cy, s }; opacity; x/y: slide offsets in view px.
          set({ cam, opacity = 1, x = 0, y = 0, z = 1, clampCam = true } = {}) {
            const c = clampCam ? this.clamp(cam || frame.cam.scroll(0)) : cam;
            const s = c.s;
            const tx = vw / 2 - c.cx * kk * s + x;
            const ty = vh / 2 - c.cy * kk * s + y;
            css(img, { transform: `translate(${tx}px, ${ty}px) scale(${s})` });
            css(wrap, { opacity: String(opacity), visibility: opacity <= 0.001 ? 'hidden' : 'visible', zIndex: String(z) });
            this.lastCam = c;
          },
          hide() {
            css(wrap, { opacity: '0', visibility: 'hidden' });
          },
        };
        shot.hide();
        return shot;
      },
      // Page point (page px) seen through cam -> stage px. Ignores tilt (keep the cursor off tilted frames).
      toStage(cam, pxp, pyp) {
        const { dx, dy, scale } = this.state;
        const lx = vw / 2 + (pxp - cam.cx) * kk * cam.s;
        const ly = chromeH + vh / 2 + (pyp - cam.cy) * kk * cam.s;
        const cxF = w / 2;
        const cyF = (vh + chromeH) / 2;
        return [this.x + dx + cxF + (lx - cxF) * scale, this.y + dy + cyF + (ly - cyF) * scale];
      },
    };
    frame.setUrl(opts.url || '/');
    frame.set({});
    return frame;
  }

  // Shows exactly one or two shots: a crossfade between `from` and `to` with progress p.
  function crossfade(from, to, p, camFrom, camTo) {
    if (from && p < 1) from.set({ cam: camFrom, opacity: 1, z: 1 });
    if (to) to.set({ cam: camTo, opacity: p, z: 2 });
    if (from && p >= 1) from.hide();
  }
  // Slide: `to` pushes `from` out horizontally (dir 1 = to the left). p is eased progress.
  function slide(frame, from, to, p, camFrom, camTo, dir = 1) {
    const d = frame.vw * dir;
    if (from && p < 1) from.set({ cam: camFrom, opacity: 1, x: -d * p, z: 1 });
    if (to) to.set({ cam: camTo, opacity: 1, x: d * (1 - p), z: 2 });
    if (from && p >= 1) from.hide();
  }

  // ---------- cursor ----------
  const ARROW = `<svg viewBox="0 0 28 28" width="28" height="28" xmlns="http://www.w3.org/2000/svg">
    <path d="M4.5 3.2 L4.5 22.6 L9.6 17.9 L13.1 25.6 L16.6 24.1 L13.2 16.5 L20.2 16.5 Z" fill="#ffffff" stroke="#0a0a0a" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

  // path(t, [[time, x, y, ease?, arc?], ...]) -> [x, y]. arc bends a move sideways (fraction of its length).
  function path(t, pts) {
    if (t <= pts[0][0]) return [pts[0][1], pts[0][2]];
    const last = pts[pts.length - 1];
    if (t >= last[0]) return [last[1], last[2]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      if (t >= a[0] && t < b[0]) {
        const p = getEase(b[3] || 'expoInOut')((t - a[0]) / (b[0] - a[0]));
        const x = lerp(a[1], b[1], p);
        const y = lerp(a[2], b[2], p);
        const arc = b[4] ?? 0.12;
        const dx = b[1] - a[1];
        const dy = b[2] - a[2];
        const bend = Math.sin(Math.PI * p) * arc;
        return [x - dy * bend, y + dx * bend];
      }
    }
    return [last[1], last[2]];
  }

  function cursor() {
    const node = el('div', 'st-cursor', stageEl, ARROW);
    const ripples = [el('div', 'st-ripple fill', stageEl), el('div', 'st-ripple', stageEl), el('div', 'st-ripple', stageEl)];
    return {
      el: node,
      // render(t, x, y, { opacity, clicks: [{ t, x, y }] })
      render(t, x, y, o = {}) {
        const opacity = o.opacity ?? 1;
        let press = 0;
        let ri = 0;
        ripples.forEach((r) => css(r, { opacity: '0' }));
        for (const c of o.clicks || []) {
          const d = t - c.t;
          if (d > -0.12 && d < 0.18) press = Math.max(press, 1 - Math.abs(d + 0.0) / 0.18);
          if (d >= 0 && d < 0.7 && ri < 2) {
            const pr = ease.expoOut(d / 0.7);
            const fill = ripples[0];
            css(fill, { opacity: String((1 - pr) * 0.9 * opacity), transform: `translate(${c.x}px, ${c.y}px) scale(${0.3 + pr * 0.9})` });
            const ring = ripples[1 + ri];
            css(ring, { opacity: String((1 - pr) * opacity), transform: `translate(${c.x}px, ${c.y}px) scale(${0.25 + pr * 1.35})` });
            ri++;
          }
        }
        const sc = 1 - 0.14 * clamp(press);
        css(node, { opacity: String(opacity), transform: `translate(${x - 4}px, ${y - 3}px) scale(${sc})` });
      },
    };
  }

  // ---------- chapter label + progress ----------
  // chapter({ x, y }) -> render(t, [{ t0, t1, n: '02', label: 'Onboarding' }])
  function chapter(opts = {}) {
    const node = el('div', 'st-chapter', stageEl);
    css(node, { left: px(opts.x ?? 130), top: px(opts.y ?? H - 52) });
    const n = el('span', 'n', node);
    const sep = el('span', null, node, '·');
    const lab = el('span', null, node);
    let last = '';
    return {
      el: node,
      render(t, chapters) {
        const c = chapters.find((ch) => t >= ch.t0 && t < ch.t1);
        if (!c) { css(node, { opacity: '0' }); return; }
        const key = c.n + c.label;
        if (key !== last) { n.textContent = c.n; lab.textContent = c.label; last = key; }
        const pin = seg(t, c.t0, c.t0 + 0.7, 'expoOut');
        const pout = seg(t, c.t1 - 0.45, c.t1, 'cubicIn');
        const y = (1 - pin) * 24 - pout * 24;
        [n, sep, lab].forEach((s, i) => {
          const pi = seg(t, c.t0 + i * 0.06, c.t0 + 0.7 + i * 0.06, 'expoOut');
          css(s, { transform: `translateY(${(1 - pi) * 24 - pout * 24}px)` });
        });
        css(node, { opacity: String(Math.min(pin * 1.4, 1 - pout)) });
        return y;
      },
    };
  }

  function progress() {
    const track = el('div', 'st-progress-track', stageEl);
    const bar = el('div', 'st-progress', stageEl);
    css(bar, { width: px(W) });
    return {
      render(p, opacity = 1) {
        css(bar, { transform: `scaleX(${clamp(p)})`, opacity: String(opacity) });
        css(track, { opacity: String(opacity) });
      },
    };
  }

  // ---------- title card ----------
  // One title grammar for every film. title({ title, sub, mono, size, maxW, align, box, delays })
  //   size: 150 for an opening card, 128 for a closing card. A long name is fitted to maxW (cap width).
  //   sub: a string, or an array of lines { html, fg } (fg: full-strength text instead of dim).
  //   align: 'center' (default) or 'left'; box: extra CSS for the card (e.g. { left, right } for 'left').
  //   delays: per-line rise delays (s); default 0.16 s apart.
  // render(t, t0, t1, { outDur }): lines rise in from masks, then the card lifts away.
  function title(opts = {}) {
    const node = el('div', 'st-title', stageEl);
    if (opts.align === 'left') css(node, { alignItems: 'flex-start', textAlign: 'left' });
    if (opts.box) css(node, opts.box);
    const size = opts.size || 150;
    const subSize = opts.subSize || Math.round(size * 0.22);
    const lines = [];
    const add = (cls, text, fs) => {
      const line = el('div', 'st-line ' + cls, node);
      css(line, { fontSize: px(fs) });
      const inner = el('span', null, line);
      inner.innerHTML = text;
      lines.push(inner);
      return line;
    };
    const big = add('st-t-big', opts.title || '', size);
    const subs = opts.sub == null ? [] : Array.isArray(opts.sub) ? opts.sub : [{ html: opts.sub }];
    subs.forEach((s, i) => {
      const l = add('st-t-sub', typeof s === 'string' ? s : s.html, subSize);
      if (s.fg) css(l, { color: 'var(--fg)' });
      if (i > 0) css(l, { marginTop: '4px' });
    });
    if (opts.mono) add('st-t-mono', `<i></i>${opts.mono}`, 16);
    const maxW = opts.maxW || 1180;
    let fitted = false;
    const fit = () => {
      if (fitted) return;
      fitted = true;
      const w = big.firstChild.getBoundingClientRect().width;
      if (w > maxW) css(big, { fontSize: px(Math.floor((size * maxW) / w)) });
    };
    return {
      el: node,
      render(t, t0, t1, o = {}) {
        const outDur = o.outDur ?? 0.7;
        const visible = t >= t0 - 0.01 && t <= t1;
        css(node, { visibility: visible ? 'visible' : 'hidden' });
        if (!visible) return;
        fit();
        const pout = seg(t, t1 - outDur, t1, 'expoIn');
        lines.forEach((ln, i) => {
          const d = opts.delays ? opts.delays[i] ?? i * 0.16 : i * 0.16;
          const pin = seg(t, t0 + d, t0 + 1.25 + d, 'expoOut');
          css(ln, { transform: `translateY(${(1 - pin) * 105}%)`, opacity: String(clamp(pin * 1.6)) });
        });
        css(node, { opacity: String(1 - pout), transform: `translateY(${-pout * 26}px) scale(${1 - pout * 0.02})` });
      },
    };
  }

  // A small label in Plex Mono, e.g. to say which account is on screen.
  function note(opts = {}) {
    const node = el('div', 'st-note', stageEl, `<i></i><span></span>`);
    const span = node.querySelector('span');
    css(node, { left: px(opts.x ?? 0), top: px(opts.y ?? 0) });
    return {
      el: node,
      render(text, opacity, dy = 0) {
        if (span.textContent !== text) span.textContent = text;
        css(node, { opacity: String(opacity), transform: `translateY(${dy}px)` });
      },
    };
  }

  window.Stage = {
    ease, clamp, lerp, mix, seg, k, timeline, path, union, center,
    init, ready, browser, crossfade, slide, cursor, chapter, progress, title, note, el,
    get width() { return W; },
    get height() { return H; },
    get root() { return stageEl; },
  };
})();
