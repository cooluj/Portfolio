/* Director: sequences captured stills inside one Stage browser frame.
 *
 *   const D = Director({ w: 1180, y: 40, host: '127.0.0.1:5055', shots: BOXES.shots, base: '../../../public/' });
 *   D.seg({ id, slug, t0, url, cam: (t) => camera, xin: 0.4, mode: 'cut' | 'dip' | 'slide', camId })
 *       A segment shows still `slug` from t0 until the next segment starts. How it arrives:
 *         cut    a hard cut at t0 (the default when xin <= 0.2): a state change on the same page, timed to
 *                the click ripple, so it reads as the UI responding rather than two stills dissolving.
 *         dip    page navigation (the default otherwise): the viewport only, not the chrome, dips through
 *                #121212 over 8 frames (4 out, 4 in). Two stills are never on screen at once.
 *         slide  `to` pushes `from` out horizontally over xin seconds.
 *   D.cursorIn(t, [x, y])   cursor fades in at stage point x, y
 *   D.move(t, id, [px, py], ease?, dur?)   cursor arrives at page point px, py of segment `id` at time t
 *   D.click(t, id, [px, py])   arrives and clicks (press + ember ripple)
 *   D.cursorOut(t)   cursor fades out where it is
 *   D.end(t)   end of the last segment
 *   D.render(t)   call from window.__render
 *
 * Cursor waypoints are anchored to page coordinates and re-projected through the live camera every
 * frame, so the cursor stays on its target while the camera pushes in or pans.
 * Needs stage.js.
 */
(function () {
  'use strict';
  const S = window.Stage;

  window.Director = function Director(opts = {}) {
    const frame = S.browser(opts);
    const DIP = opts.dip ?? 8 / 30;
    const dipEl = S.el('div', null, frame.view);
    Object.assign(dipEl.style, { position: 'absolute', inset: '0', background: '#121212', zIndex: '10', opacity: '0', pointerEvents: 'none' });
    const shotsInfo = opts.shots || (window.BOXES && window.BOXES.shots) || {};
    const base = opts.base ?? '../../../public/';
    const dsf = opts.dsf || 2;
    const shotEls = {};
    const segs = [];
    const byId = {};
    const way = [];
    const vis = [];
    let endT = Infinity;

    const shotFor = (slug) => {
      if (!shotEls[slug]) {
        const info = shotsInfo[slug];
        if (!info) throw new Error('unknown still ' + slug);
        shotEls[slug] = frame.shot({ ...info, src: info.src || base + info.file }, dsf);
      }
      return shotEls[slug];
    };
    const camOf = (id, t) => {
      const s = byId[id];
      if (!s) throw new Error('unknown segment ' + id);
      return shotFor(s.slug).clamp(s.cam(t));
    };
    const posOf = (w, t) => (w.id ? frame.toStage(camOf(w.id, t), w.p[0], w.p[1]) : w.p);

    const D = {
      frame,
      cam: frame.cam,
      B: shotsInfo,
      shotCam: camOf,
      seg(s) {
        const seg = { xin: 0.4, url: '/', ...s };
        if (seg.mode !== 'slide') seg.mode = seg.xin <= 0.2 ? 'cut' : 'dip';
        seg.id = seg.id || seg.slug;
        shotFor(seg.slug);
        segs.push(seg);
        segs.sort((a, b) => a.t0 - b.t0);
        byId[seg.id] = seg.camId && seg.camId !== seg.id ? { ...seg, cam: (t) => byId[seg.camId].cam(t) } : seg;
        return seg;
      },
      end(t) { endT = t; },
      cursorIn(t, p) { way.push({ t, p, dur: 0 }); vis.push([t, 1]); },
      cursorOut(t) { vis.push([t, 0]); },
      move(t, id, p, ease, dur = 0.85) { way.push({ t, id, p, ease, dur }); },
      click(t, id, p) { way.push({ t, id, p, ease: 'cubicInOut', dur: 0.25, click: true }); },

      cursorAt(t) {
        const w = [...way].sort((a, b) => a.t - b.t);
        if (!w.length) return null;
        if (t <= w[0].t) return posOf(w[0], t);
        for (let i = 0; i < w.length - 1; i++) {
          const a = w[i];
          const b = w[i + 1];
          if (t >= a.t && t < b.t) {
            const start = Math.max(a.t, b.t - (b.dur || 0.85));
            const pa = posOf(a, t);
            const pb = posOf(b, t);
            if (t < start) return pa;
            const p = S.ease[b.ease || 'expoInOut']((t - start) / (b.t - start));
            const dx = pb[0] - pa[0];
            const dy = pb[1] - pa[1];
            const bend = Math.sin(Math.PI * p) * 0.08;
            return [S.lerp(pa[0], pb[0], p) - dy * bend, S.lerp(pa[1], pb[1], p) + dx * bend];
          }
        }
        return posOf(w[w.length - 1], t);
      },
      cursorOpacity(t) {
        const v = [...vis].sort((a, b) => a[0] - b[0]);
        let o = 0;
        for (const [vt, on] of v) {
          if (t < vt) break;
          o = on ? S.seg(t, vt, vt + 0.3, 'cubicOut') : 1 - S.seg(t, vt, vt + 0.3, 'cubicIn');
        }
        return o;
      },

      render(t) {
        Object.values(shotEls).forEach((s) => s.hide());
        let i = -1;
        for (let j = 0; j < segs.length; j++) if (t >= segs[j].t0) i = j;
        dipEl.style.opacity = '0';
        if (i >= 0 && t < endT) {
          const cur = segs[i];
          const curShot = shotFor(cur.slug);
          const camCur = curShot.clamp(cur.cam(t));
          const len = cur.mode === 'dip' ? DIP : cur.mode === 'slide' ? cur.xin : 0;
          const p = len > 0 ? S.clamp((t - cur.t0) / len) : 1;
          const prev = segs[i - 1];
          if (prev && p < 1 && prev.slug !== cur.slug) {
            const prevShot = shotFor(prev.slug);
            const camPrev = prevShot.clamp(prev.cam(t));
            if (cur.mode === 'slide') S.slide(frame, prevShot, curShot, S.ease.expoInOut(p), camPrev, camCur);
            else {
              // Dip: the outgoing still fades to #121212, then the incoming one fades up from it.
              if (p < 0.5) { prevShot.set({ cam: camPrev, opacity: 1 }); curShot.hide(); }
              else { curShot.set({ cam: camCur, opacity: 1 }); prevShot.hide(); }
              dipEl.style.opacity = String(S.ease.sineInOut(1 - Math.abs(2 * p - 1)));
            }
            frame.setUrl(p < 0.5 ? prev.url : cur.url);
          } else {
            curShot.set({ cam: camCur, opacity: 1 });
            frame.setUrl(cur.url);
          }
        }
        if (!D.cursor) D.cursor = S.cursor();
        const pos = D.cursorAt(t) || [0, 0];
        const clicks = way.filter((w) => w.click && t >= w.t - 0.2 && t < w.t + 0.8).map((w) => {
          const [x, y] = posOf(w, t);
          return { t: w.t, x, y };
        });
        D.cursor.render(t, pos[0], pos[1], { opacity: D.cursorOpacity(t), clicks });
      },
    };
    return D;
  };
})();
