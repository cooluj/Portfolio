/* Wizard of Oz diagram for the Hands-free reading film and loop.
 *
 * Three nodes, as the case study describes the setup: the reader speaks or gestures, a hidden
 * teammate operates the iPad, the projection on the ceiling responds. An ember pulse travels
 * Reader -> Hidden teammate -> Projection -> Reader. Node copy is the case study's own copy.
 *
 * WozDiagram(Stage, parent) -> { el, render(tp, build, opts) }
 *   tp     pulse clock in seconds (the pulse is hidden while tp < 0)
 *   build  seconds since the diagram started drawing itself in (Infinity = fully drawn)
 *   opts   { past: true } lets node flashes from before tp = 0 show (for a seamless loop)
 * Everything is a pure function of its arguments.
 */
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const STYLE = `
  .woz { position:absolute; left:0; top:0; transform-origin:0 0; }
  .woz svg { position:absolute; left:0; top:0; overflow:visible; }
  .woz-lab { position:absolute; white-space:nowrap; }
  .woz-lab.c { transform:translateX(-50%); text-align:center; }
  .woz-k { font:400 15px/1 'IBM Plex Mono', ui-monospace, monospace; color:var(--dim); letter-spacing:.02em; display:flex; align-items:center; gap:9px; }
  .woz-lab.c .woz-k { justify-content:center; }
  .woz-k i { width:6px; height:6px; border-radius:50%; background:var(--ember); display:inline-block; }
  .woz-h { font-weight:700; font-size:25px; letter-spacing:-.02em; color:var(--fg); margin-top:12px; line-height:1.1; }
  .woz-s { font-weight:500; font-size:16px; letter-spacing:-.005em; color:var(--dim); margin-top:7px; line-height:1.3; }
  .woz-tag { position:absolute; font:400 14px/1 'IBM Plex Mono', ui-monospace, monospace; color:#7a7a7a; letter-spacing:.04em;
    background:#0b0b0b; padding:0 8px; }
  `;

  const node = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };

  window.WozDiagram = function (S, parent) {
    if (!document.querySelector('style[data-woz]')) {
      const st = document.createElement('style');
      st.dataset.woz = '1';
      st.textContent = STYLE;
      document.head.appendChild(st);
    }
    const W = 800, H = 680, R = 58;
    const root = S.el('div', 'woz', parent);
    Object.assign(root.style, { width: W + 'px', height: H + 'px' });
    const svg = node('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, root);
    const defs = node('defs', {}, svg);
    const blur = node('filter', { id: 'woz-blur', x: '-200%', y: '-200%', width: '500%', height: '500%' }, defs);
    node('feGaussianBlur', { stdDeviation: '7' }, blur);

    const P = { R: { x: 140, y: 470 }, T: { x: 660, y: 470 }, P: { x: 400, y: 200 } };

    // The hidden teammate's corner: a dashed screen with a tag.
    const zone = node('rect', { x: 516, y: 370, width: 288, height: 290, rx: 22, fill: 'none', stroke: 'rgba(255,255,255,.22)',
      'stroke-width': 1.4, 'stroke-dasharray': '5 7' }, svg);
    const zoneTag = S.el('div', 'woz-tag', root, 'out of sight');
    Object.assign(zoneTag.style, { left: '540px', top: '364px' });

    // Edges: quadratic curves between node rims, each with an arrowhead.
    const unit = (ax, ay, bx, by) => { const d = Math.hypot(bx - ax, by - ay); return [(bx - ax) / d, (by - ay) / d]; };
    const edgeDefs = [
      { a: 'R', b: 'T', c: [400, 470] },
      { a: 'T', b: 'P', c: [650, 260] },
      { a: 'P', b: 'R', c: [150, 260] },
    ];
    const edges = edgeDefs.map((e) => {
      const A = P[e.a], B = P[e.b];
      const ua = unit(A.x, A.y, e.c[0], e.c[1]);
      const ub = unit(B.x, B.y, e.c[0], e.c[1]);
      const gap = R + 16;
      const s = [A.x + ua[0] * gap, A.y + ua[1] * gap];
      const f = [B.x + ub[0] * (gap + 2), B.y + ub[1] * (gap + 2)];
      const d = `M${s[0]} ${s[1]} Q${e.c[0]} ${e.c[1]} ${f[0]} ${f[1]}`;
      const base = node('path', { d, fill: 'none', stroke: 'rgba(255,255,255,.26)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, svg);
      const len = base.getTotalLength();
      // Arrowhead along the tangent at the end.
      const tan = unit(e.c[0], e.c[1], f[0], f[1]);
      const ang = Math.atan2(tan[1], tan[0]);
      const hl = 11, spread = 0.5;
      const p1 = [f[0] - hl * Math.cos(ang - spread), f[1] - hl * Math.sin(ang - spread)];
      const p2 = [f[0] - hl * Math.cos(ang + spread), f[1] - hl * Math.sin(ang + spread)];
      const head = node('path', { d: `M${p1[0]} ${p1[1]} L${f[0]} ${f[1]} L${p2[0]} ${p2[1]}`, fill: 'none', stroke: 'rgba(255,255,255,.4)',
        'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
      const trail = node('path', { d, fill: 'none', stroke: '#ff6b35', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0 }, svg);
      base.setAttribute('stroke-dasharray', `${len} ${len}`);
      return { ...e, base, head, trail, len };
    });

    // Nodes: a ring, a flash ring, a ripple and a line icon.
    const icons = {
      // Reader lying down on a pillow, with two small arcs for speech.
      R: `<rect x="-30" y="6" width="18" height="7" rx="3.5"/><circle cx="-19" cy="-2" r="7"/>
          <path d="M-10 6 H6 L13 -3 L20 6 H27"/><path d="M-6 -14 a9 9 0 0 1 0 12" opacity=".7"/><path d="M-1 -19 a15 15 0 0 1 0 22" opacity=".45"/>`,
      // A tablet with a fingertip on it.
      T: `<rect x="-15" y="-21" width="30" height="42" rx="5"/><path d="M-4 16 H4"/><circle cx="4" cy="2" r="4.5"/>`,
      // A ceiling line with an open book under it.
      P: `<path d="M-28 -24 H28"/><path d="M-22 -10 Q-11 -14 0 -10 Q11 -14 22 -10 V16 Q11 12 0 16 Q-11 12 -22 16 Z"/><path d="M0 -10 V16"/>`,
    };
    const nodes = {};
    for (const key of ['R', 'T', 'P']) {
      const g = node('g', { transform: `translate(${P[key].x} ${P[key].y})` }, svg);
      const ripple = node('circle', { r: R, fill: 'none', stroke: '#ff6b35', 'stroke-width': 1.5, opacity: 0 }, g);
      const disc = node('circle', { r: R, fill: '#111111', stroke: 'rgba(255,255,255,.2)', 'stroke-width': 1.5 }, g);
      const flash = node('circle', { r: R, fill: 'rgba(255,107,53,.07)', stroke: '#ff6b35', 'stroke-width': 2, opacity: 0 }, g);
      const ic = node('g', { fill: 'none', stroke: '#fafafa', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
      ic.innerHTML = icons[key];
      nodes[key] = { g, ripple, disc, flash, ic };
    }

    const label = (x, y, center, k, h, s) => {
      const n = S.el('div', 'woz-lab' + (center ? ' c' : ''), root,
        `<div class="woz-k"><i></i>${k}</div><div class="woz-h">${h}</div><div class="woz-s">${s}</div>`);
      Object.assign(n.style, { left: x + 'px', top: y + 'px' });
      return n;
    };
    const labels = {
      R: label(P.R.x, P.R.y + R + 26, true, 'Reader', 'Speak or gesture', 'Interact while lying down.'),
      T: label(P.T.x, P.T.y + R + 26, true, 'Hidden teammate', 'Operate the iPad', 'Simulate recognition and response.'),
      P: label(P.P.x, P.P.y - R - 128, true, 'Projection', 'See the book respond', 'Continue reading on the ceiling.'),
    };

    // Pulse: a soft halo, a bright head.
    const halo = node('circle', { r: 15, fill: '#ff6b35', opacity: 0, filter: 'url(#woz-blur)' }, svg);
    const headDot = node('circle', { r: 6, fill: '#ff6b35', opacity: 0 }, svg);

    const E = 10 / 6; // one edge every 1.667 s: two full cycles in a 10 s loop
    const TRAVEL = 0.66;
    const dests = ['T', 'P', 'R'];
    const mod = (a, n) => ((a % n) + n) % n;

    function render(tp, build = Infinity, opts = {}) {
      const ease = S.ease;
      // Build-in: nodes, then edges, then the hidden zone.
      const order = { R: 0.0, T: 0.25, P: 0.5 };
      for (const key of ['R', 'T', 'P']) {
        const p = S.seg(build, order[key], order[key] + 0.9, 'expoOut');
        const n = nodes[key];
        n.g.setAttribute('transform', `translate(${P[key].x} ${P[key].y}) scale(${0.8 + 0.2 * p})`);
        n.g.setAttribute('opacity', String(S.clamp(p * 1.4)));
        const lp = S.seg(build, order[key] + 0.2, order[key] + 1.2, 'expoOut');
        labels[key].style.opacity = String(S.clamp(lp * 1.5));
        labels[key].style.marginTop = (1 - lp) * 18 + 'px';
      }
      edges.forEach((e, i) => {
        const p = S.seg(build, 0.8 + i * 0.32, 1.7 + i * 0.32, 'cubicInOut');
        e.base.setAttribute('stroke-dashoffset', String(e.len * (1 - p)));
        e.head.setAttribute('opacity', String(S.seg(p, 0.85, 1)));
      });
      const zp = S.seg(build, 1.6, 2.4, 'cubicOut');
      zone.setAttribute('opacity', String(zp));
      zoneTag.style.opacity = String(zp);

      // Pulse.
      const kk = Math.floor(tp / E);
      const u = tp / E - kk;
      const live = tp >= 0;
      edges.forEach((e) => e.trail.setAttribute('opacity', '0'));
      if (live && u < TRAVEL) {
        const e = edges[mod(kk, 3)];
        const q = ease.cubicInOut(u / TRAVEL);
        const pos = q * e.len;
        const pt = e.base.getPointAtLength(pos);
        const fade = S.seg(u, 0, 0.08) * (1 - S.seg(u, TRAVEL - 0.06, TRAVEL));
        const trailLen = 110 * Math.sin(Math.PI * q) + 8;
        const a = Math.max(0, pos - trailLen);
        e.trail.setAttribute('stroke-dasharray', a > 0 ? `0 ${a} ${pos - a} ${e.len * 2}` : `${pos} ${e.len * 2}`);
        e.trail.setAttribute('opacity', String(0.9 * fade));
        headDot.setAttribute('cx', pt.x); headDot.setAttribute('cy', pt.y); headDot.setAttribute('opacity', String(fade));
        halo.setAttribute('cx', pt.x); halo.setAttribute('cy', pt.y); halo.setAttribute('opacity', String(0.55 * fade));
      } else {
        headDot.setAttribute('opacity', '0');
        halo.setAttribute('opacity', '0');
      }

      // Node flashes: each arrival lights the ring, then it cools; a ripple leaves the rim.
      for (const key of ['R', 'T', 'P']) {
        let glow = 0, rip = 0, ripR = R;
        if (live || opts.past) {
          for (let j = kk; j >= kk - 3; j--) {
            if (dests[mod(j, 3)] !== key) continue;
            if (!opts.past && j < 0) continue;
            const arrive = j * E + TRAVEL * E;
            const d = tp - arrive;
            if (d < 0) continue;
            glow = Math.max(glow, Math.exp(-d * 1.5));
            if (d < 1.1) { const q = ease.expoOut(d / 1.1); rip = (1 - q) * 0.7; ripR = R + q * 30; }
            break;
          }
        }
        const n = nodes[key];
        n.flash.setAttribute('opacity', String(glow));
        n.ripple.setAttribute('opacity', String(rip));
        n.ripple.setAttribute('r', String(ripR));
      }
    }

    return { el: root, width: W, height: H, render, period: E * 3 };
  };
})();
