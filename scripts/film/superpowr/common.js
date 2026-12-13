/* Superpowr film pieces shared by film.html and loop.html. Needs stage.js.
 *
 * Every picture here is a real capture or a real Figma frame from public/images/:
 *   superpowr-landing-before.webp  the original homepage, a supplied capture only 450 x 281 px. It is never
 *                                  blown up to fill the frame: device.capture() shows it as a card at about
 *                                  its own size (540 px) on a dark backdrop. before-4x.webp is the same capture
 *                                  upscaled once with a bicubic filter (prep.sh), used only as a smoother source.
 *   superpowr-landing-after.webp   the redesigned production homepage, light (1600 x 827)
 *   superpowr-dark.webp            the same page in dark mode (1600 x 827)
 *   superpowr-concept-*.webp       the high-fidelity redesign concept, exported from Figma
 *   superpowr-research-plan.webp   the research plan (participant counts in it are placeholders)
 *
 * Device: a browser frame whose view holds stacked layers that share one camera, so a wipe between
 * two captures keeps the exact framing. Page coordinates are the after capture's pixels (1600 wide,
 * of which 1586 are page and 14 are the scrollbar, kept just outside the view).
 */
(function () {
  'use strict';
  const S = window.Stage;
  const IMG = '../../../public/images/';
  const PAGE_W = 1586;
  const PAGE_H = 827;

  const STYLE = `
  .sp-view { position:absolute; left:0; overflow:hidden; background:#f6f1ec; }
  .sp-layer { position:absolute; left:0; top:0; width:100%; height:100%; overflow:hidden; }
  .sp-layer img { position:absolute; left:0; top:0; transform-origin:0 0; display:block; }
  .sp-divider { position:absolute; top:0; width:2px; margin-left:-1px; height:100%; background:#ff6b35; z-index:20; }
  .sp-ring { position:absolute; left:0; top:0; border-radius:50%; border:1.5px solid #ff6b35; z-index:20; pointer-events:none; }
  .sp-tag { position:absolute; bottom:16px; z-index:21; font:500 14px/1 'IBM Plex Mono', ui-monospace, monospace; letter-spacing:.06em;
    color:#fafafa; background:rgba(10,10,10,.82); padding:8px 11px; border-radius:6px; white-space:nowrap; }
  .sp-cap { position:absolute; z-index:62; overflow:hidden; white-space:nowrap; font-weight:500; letter-spacing:-.012em; line-height:1.25; }
  .sp-cap > span { display:inline-block; }
  .sp-card-stage { position:absolute; inset:0; background:#141414; perspective:1600px; }
  .sp-card { position:absolute; left:50%; top:50%; border-radius:8px; overflow:hidden; transform-origin:50% 50%;
    box-shadow:0 0 0 1px rgba(255,255,255,.10), 0 40px 80px -30px rgba(0,0,0,.95), 0 16px 30px -18px rgba(0,0,0,.8); }
  .sp-card img { display:block; width:100%; height:100%; }
  .sp-card-note { position:absolute; left:0; right:0; text-align:center; font:400 15px/1 'IBM Plex Mono', ui-monospace, monospace;
    color:#a1a1a1; letter-spacing:.02em; white-space:nowrap; }
  .sp-card-note i { display:inline-block; width:6px; height:6px; border-radius:50%; background:#ff6b35; margin-right:10px; position:relative; top:-2px; }
  `;

  function addStyle() {
    if (document.querySelector('style[data-sp]')) return;
    const st = document.createElement('style');
    st.dataset.sp = '1';
    st.textContent = STYLE;
    document.head.appendChild(st);
  }

  // device({ w, x, y, host }) -> { frame, view, layer(name, src, natW, natH, pageW), cam helpers }
  function device(opts = {}) {
    addStyle();
    const frame = S.browser({ w: opts.w || 1180, pageW: PAGE_W, pageVH: PAGE_H, host: opts.host || '', url: opts.url || '/', x: opts.x, y: opts.y });
    // The stage browser view is replaced by our own layered view of the same size.
    frame.view.style.display = 'none';
    const view = S.el('div', 'sp-view', frame.el);
    view.style.top = frame.chromeH + 'px';
    view.style.width = frame.vw + 'px';
    view.style.height = frame.vh + 'px';
    const k = frame.vw / PAGE_W; // page px -> view px at s = 1
    const layers = {};

    // A layer shows an image whose full width spans `spanW` page px (the capture is scaled to fit).
    function layer(name, src, natW, natH, spanW = PAGE_W, z = 1) {
      const wrap = S.el('div', 'sp-layer', view);
      wrap.style.zIndex = String(z);
      const img = S.el('img', null, wrap);
      img.decoding = 'sync';
      img.src = src;
      const dispW = spanW * k;
      const dispH = (natH / natW) * dispW;
      img.style.width = dispW + 'px';
      img.style.height = dispH + 'px';
      const L = {
        wrap, img,
        pageH: (natH / natW) * spanW,
        set(cam, o = {}) {
          const tx = frame.vw / 2 - cam.cx * k * cam.s;
          const ty = frame.vh / 2 - cam.cy * k * cam.s;
          img.style.transform = `translate(${tx}px, ${ty}px) scale(${cam.s})`;
          const op = o.opacity ?? 1;
          wrap.style.opacity = String(op);
          wrap.style.visibility = op <= 0.001 ? 'hidden' : 'visible';
          wrap.style.clipPath = o.clip || 'none';
        },
        hide() { wrap.style.visibility = 'hidden'; },
      };
      layers[name] = L;
      return L;
    }

    // A small capture shown at about its own size, as a card on a dark backdrop inside the view. It ignores
    // the camera (it is never zoomed past `push`), so a wipe to a full-frame layer keeps its honest size.
    // capture(name, src, natW, natH, { w, tilt, note, z }) -> layer with .push (scale) and .tilt (0..1)
    function capture(name, src, natW, natH, o = {}) {
      const wrap = S.el('div', 'sp-layer', view);
      wrap.style.zIndex = String(o.z || 1);
      const stage = S.el('div', 'sp-card-stage', wrap);
      const cw = o.w || 540;
      const ch = Math.round((natH / natW) * cw);
      const card = S.el('div', 'sp-card', stage);
      card.style.width = cw + 'px';
      card.style.height = ch + 'px';
      const img = S.el('img', null, card);
      img.decoding = 'sync';
      img.src = src;
      const lift = o.note ? 22 : 0;
      let noteEl = null;
      if (o.note) {
        noteEl = S.el('div', 'sp-card-note', stage, `<i></i>${o.note}`);
        noteEl.style.top = frame.vh / 2 + ch / 2 - lift + 26 + 'px';
      }
      const L = {
        wrap, img, card, push: 1, tilt: 1,
        set(cam, op = {}) {
          const tl = L.tilt;
          card.style.transform = `translate(-50%, calc(-50% - ${lift}px)) rotateX(${3 * tl}deg) rotateY(${-7 * tl}deg) scale(${L.push})`;
          const opacity = op.opacity ?? 1;
          wrap.style.opacity = String(opacity);
          wrap.style.visibility = opacity <= 0.001 ? 'hidden' : 'visible';
          wrap.style.clipPath = op.clip || 'none';
        },
        hide() { wrap.style.visibility = 'hidden'; },
      };
      layers[name] = L;
      return L;
    }

    // Page point -> view px through a camera.
    const toView = (cam, x, y) => [frame.vw / 2 + (x - cam.cx) * k * cam.s, frame.vh / 2 + (y - cam.cy) * k * cam.s];
    const home = { cx: PAGE_W / 2, cy: PAGE_H / 2, s: 1 };
    // Camera that keeps the view inside the page while zooming toward (fx, fy).
    const toward = (fx, fy, s) => {
      const hw = PAGE_W / 2 / s;
      const hh = PAGE_H / 2 / s;
      return { cx: S.clamp(fx, hw, PAGE_W - hw), cy: S.clamp(fy, hh, PAGE_H - hh), s };
    };

    // Vertical wipe: `to` covers the part of the view right of x = (1 - p) * width. Divider on the seam.
    const divider = S.el('div', 'sp-divider', view);
    const ring = S.el('div', 'sp-ring', view);
    const tagL = S.el('div', 'sp-tag', view, 'Before');
    const tagR = S.el('div', 'sp-tag', view, 'After');
    tagL.style.left = '16px';

    const hideFx = () => { divider.style.opacity = '0'; ring.style.opacity = '0'; tagL.style.opacity = '0'; tagR.style.opacity = '0'; };

    return {
      frame, view, layers, layer, capture, toView, home, toward, k, PAGE_W, PAGE_H,
      hideFx,
      // p: 0 shows only `from`, 1 only `to`. tags: label opacity.
      wipe(from, to, cam, p, tags = 0) {
        const x = (1 - p) * frame.vw;
        from.set(cam, { opacity: p >= 1 ? 0 : 1 });
        to.set(cam, { opacity: p <= 0 ? 0 : 1, clip: `inset(0 0 0 ${x}px)` });
        const edge = Math.min(S.seg(p, 0, 0.04), 1 - S.seg(p, 0.96, 1));
        divider.style.left = x + 'px';
        divider.style.opacity = String(edge);
        tagL.style.opacity = String(tags);
        tagR.style.opacity = String(tags);
        // Tags clip with the side they belong to.
        tagL.style.clipPath = `inset(0 ${Math.max(0, 16 + tagL.offsetWidth - x)}px 0 0)`;
        // The after tag rides just right of the seam, inside the after side.
        tagR.style.left = x + 16 + 'px';
      },
      // Circular reveal of `to` from page point (px, py), p in 0..1.
      circle(from, to, cam, p, px, py) {
        const [ox, oy] = toView(cam, px, py);
        const far = Math.max(Math.hypot(ox, oy), Math.hypot(frame.vw - ox, oy), Math.hypot(ox, frame.vh - oy), Math.hypot(frame.vw - ox, frame.vh - oy));
        const r = p * far;
        from.set(cam, { opacity: p >= 1 ? 0 : 1 });
        to.set(cam, { opacity: p <= 0 ? 0 : 1, clip: `circle(${r}px at ${ox}px ${oy}px)` });
        const ro = p <= 0 || p >= 1 ? 0 : Math.min(S.seg(p, 0, 0.05), 1 - S.seg(p, 0.55, 1));
        ring.style.opacity = String(ro);
        ring.style.width = ring.style.height = 2 * r + 'px';
        ring.style.transform = `translate(${ox - r}px, ${oy - r}px)`;
      },
    };
  }

  // A one-line caption that rises out of a mask. caption({ x, y, size, color }) -> render(text, pin, pout)
  function caption(opts = {}) {
    addStyle();
    const node = S.el('div', 'sp-cap', S.root);
    node.style.left = (opts.x ?? 0) + 'px';
    node.style.top = (opts.y ?? 0) + 'px';
    node.style.fontSize = (opts.size || 24) + 'px';
    node.style.color = opts.color || '#fafafa';
    if (opts.align === 'right') { node.style.left = 'auto'; node.style.right = (opts.right ?? 0) + 'px'; }
    if (opts.mono) { node.style.fontFamily = "'IBM Plex Mono', ui-monospace, monospace"; node.style.fontWeight = '400'; node.style.letterSpacing = '.01em'; }
    const span = S.el('span', null, node);
    let last = null;
    return {
      el: node,
      render(text, pin, pout = 0) {
        if (last !== text) { span.innerHTML = text; last = text; }
        node.style.visibility = pin <= 0 || pout >= 1 ? 'hidden' : 'visible';
        span.style.transform = `translateY(${(1 - pin) * 110 - pout * 110}%)`;
        node.style.opacity = String(Math.min(S.clamp(pin * 1.5), 1 - pout));
      },
    };
  }

  window.SP = { device, caption, IMG, PAGE_W, PAGE_H };
})();
