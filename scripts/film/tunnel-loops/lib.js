// Shared helpers for the tunnel loops. Every frame is a pure function of t in [0, T): anything that moves is
// periodic in T, so frame 150 equals frame 0 and the loop is seamless.
(function () {
  const T = 5;
  const TAU = Math.PI * 2;
  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Improved Perlin noise (3D), seeded permutation.
  const perm = new Uint8Array(512);
  {
    const r = rng(20261213);
    const p = [];
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const s = p[i]; p[i] = p[j]; p[j] = s; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  }
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + (b - a) * t;
  function grad(h, x, y, z) {
    h &= 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  }
  function noise3(x, y, z) {
    let X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
    const u = fade(x), v = fade(y), w = fade(z);
    const A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z, B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    return lerp(
      lerp(lerp(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u), lerp(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u), lerp(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u), v),
      w,
    );
  }
  function fbm(x, y, z, oct = 5, lac = 2.03, gain = 0.5) {
    let s = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { s += a * noise3(x * f, y * f, z * f + i * 7.13); f *= lac; a *= gain; }
    return s;
  }
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const mixc = (c, d, t) => [mix(c[0], d[0], t), mix(c[1], d[1], t), mix(c[2], d[2], t)];
  // stops: [[pos, [r, g, b]], ...] sorted by pos
  function ramp(stops, x) {
    if (x <= stops[0][0]) return stops[0][1];
    for (let i = 1; i < stops.length; i++) {
      if (x <= stops[i][0]) {
        const a = stops[i - 1], b = stops[i];
        return mixc(a[1], b[1], smooth(0, 1, (x - a[0]) / (b[0] - a[0])));
      }
    }
    return stops[stops.length - 1][1];
  }
  // Seamless blend of a non-periodic field F: V(t) = ((1 - w) F(t) + w F(t - T)) / norm, w = t / T.
  // V(T) = F(0) = V(0); the norm keeps the contrast of zero-mean noise constant through the loop.
  function loopW(t) { const w = t / T; return [1 - w, w, 1 / Math.sqrt((1 - w) * (1 - w) + w * w)]; }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  // Soft bloom: a thresholded, blurred, quarter-size copy screened back on top.
  let bl = null;
  function bloom(ctx, amt = 0.5, blur = 6, filter = 'brightness(0.75) contrast(2.2)') {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    if (!bl) bl = canvas(W / 4, H / 4);
    const g = bl.getContext('2d');
    g.clearRect(0, 0, bl.width, bl.height);
    g.filter = `${filter} blur(${blur}px)`;
    g.drawImage(ctx.canvas, 0, 0, bl.width, bl.height);
    g.filter = 'none';
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = amt;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bl, 0, 0, W, H);
    ctx.restore();
  }
  function vignette(ctx, strength = 0.55, inner = 0.45) {
    const W = ctx.canvas.width, H = ctx.canvas.height;
    const g = ctx.createRadialGradient(W / 2, H / 2, W * inner * 0.5, W / 2, H / 2, W * 0.72);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${strength})`);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  window.L = { T, TAU, rng, noise3, fbm, clamp, smooth, mix, mixc, ramp, loopW, canvas, rgba, bloom, vignette };
})();
