/**
 * Opt-in tunnel sound for the home hero: a low, warm night-drive pad (French synth-pop mood), a soft air layer,
 * a gentle whoosh on fast scrolls and one small bell when a case-study window comes to the front.
 *
 * Nothing here runs until the visitor clicks the sound control: no AudioContext, no listeners before that.
 * buildTunnelGraph is pure (any BaseAudioContext, every change scheduled at a given time), so the same graph
 * renders offline for checking levels. TunnelAudio wires it to the page.
 */

export type TunnelAct = 'ring' | 'tunnel' | 'gallery';

export type TunnelGraph = {
  /** Fade the master to on (1) or off (0) from time `at`, over `dur` seconds. */
  fadeTo(target: 0 | 1, at: number, dur?: number): void;
  /** Shift the chord and the filter's resting point for an act. */
  setAct(act: TunnelAct, at: number): void;
  /** Scroll speed 0 to 1. Opens the filter and adds a whoosh; with `steady` (reduced motion) the pad does not move. */
  setScroll(speed: number, at: number, steady?: boolean): void;
  /** One soft, short bell. */
  cue(at: number): void;
  /** Stop every source at `at` and disconnect once they have ended. */
  stop(at: number): void;
};

/** Peak master gain. The rendered peak lands around -20 dBFS (see the offline check), well under -12. */
export const TUNNEL_LEVEL = 0.2;
const FADE = 0.6;

/** MIDI notes per act: Dmaj7 in the ring, Bm9 in the tunnel, Gmaj9 in the gallery (shared tones, so the glide is soft). */
const CHORDS: Record<TunnelAct, [number, number, number, number]> = {
  ring: [50, 54, 57, 61],
  tunnel: [47, 54, 57, 61],
  gallery: [43, 54, 57, 59],
};
/** Filter resting point per act, in Hz: darker outside, a little more open in the tunnel. */
const CUTOFF: Record<TunnelAct, number> = { ring: 460, tunnel: 640, gallery: 560 };
const PAN = [-0.35, 0.3, -0.15, 0.4];

const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

function hold(p: AudioParam, at: number) {
  // Freeze the param at its value at `at`, so a new ramp starts from where it is (Firefox lacks cancelAndHoldAtTime).
  if (typeof p.cancelAndHoldAtTime === 'function') p.cancelAndHoldAtTime(at);
  else { const v = p.value; p.cancelScheduledValues(at); p.setValueAtTime(v, at); }
}

export function buildTunnelGraph(ctx: BaseAudioContext, act: TunnelAct = 'ring', at = ctx.currentTime): TunnelGraph {
  const sources: AudioScheduledSourceNode[] = [];
  const nodes: AudioNode[] = [];
  const node = <N extends AudioNode>(n: N) => { nodes.push(n); return n; };
  const source = <N extends AudioScheduledSourceNode>(n: N) => { sources.push(n); nodes.push(n); return n; };
  const gain = (v: number) => { const g = node(ctx.createGain()); g.gain.value = v; return g; };

  // Master and a dark tape-style echo.
  const master = gain(0);
  master.connect(ctx.destination);
  const echoIn = gain(0.22);
  const delay = node(ctx.createDelay(2)); delay.delayTime.value = 0.42;
  const echoTone = node(ctx.createBiquadFilter()); echoTone.type = 'lowpass'; echoTone.frequency.value = 1800;
  const feedback = gain(0.34);
  echoIn.connect(delay); delay.connect(echoTone); echoTone.connect(feedback); feedback.connect(delay); echoTone.connect(master);

  // Pad: four voices, two detuned saws each, through one low-pass.
  const filter = node(ctx.createBiquadFilter());
  filter.type = 'lowpass'; filter.Q.value = 0.9; filter.frequency.setValueAtTime(CUTOFF[act], at);
  const pad = gain(1);
  filter.connect(pad); pad.connect(master); pad.connect(echoIn);

  // Slow sweep of the filter and a slight tape wobble in pitch.
  const sweep = source(ctx.createOscillator()); sweep.frequency.value = 0.07;
  const sweepDepth = gain(110); sweep.connect(sweepDepth); sweepDepth.connect(filter.frequency);
  const wobble = source(ctx.createOscillator()); wobble.frequency.value = 0.31;
  const wobbleDepth = gain(3.5); wobble.connect(wobbleDepth);

  const voices: OscillatorNode[][] = [];
  CHORDS[act].forEach((m, i) => {
    const pan = node(ctx.createStereoPanner()); pan.pan.value = PAN[i];
    const v = gain(i === 0 ? 0.1 : 0.075);
    v.connect(pan); pan.connect(filter);
    const pair = [-7, 7].map((cents, k) => {
      const o = source(ctx.createOscillator());
      o.type = k === 0 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(hz(m), at); o.detune.value = cents;
      wobbleDepth.connect(o.detune); o.connect(v);
      return o;
    });
    voices.push(pair);
  });
  // A sine an octave under the root, for warmth on small speakers too.
  const sub = source(ctx.createOscillator()); sub.type = 'sine'; sub.frequency.setValueAtTime(hz(CHORDS[act][0] - 12), at);
  const subGain = gain(0.12); sub.connect(subGain); subGain.connect(pad);

  // Noise: a quiet high "air" bed, and a band-passed whoosh that only speaks while scrolling.
  const len = Math.floor(ctx.sampleRate * 2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; data[i] = (seed / 2147483647) * 2 - 1; }
  const noise = source(ctx.createBufferSource()); noise.buffer = buf; noise.loop = true;
  const airHp = node(ctx.createBiquadFilter()); airHp.type = 'highpass'; airHp.frequency.value = 3800;
  const airLp = node(ctx.createBiquadFilter()); airLp.type = 'lowpass'; airLp.frequency.value = 9000;
  const air = gain(0.018);
  noise.connect(airHp); airHp.connect(airLp); airLp.connect(air); air.connect(master);
  const whooshBand = node(ctx.createBiquadFilter()); whooshBand.type = 'bandpass'; whooshBand.Q.value = 0.8; whooshBand.frequency.value = 420;
  const whoosh = gain(0);
  noise.connect(whooshBand); whooshBand.connect(whoosh); whoosh.connect(master); whoosh.connect(echoIn);

  // Bells go through their own bus so they sit under the pad.
  const bells = gain(0.9);
  bells.connect(master); bells.connect(echoIn);

  for (const s of sources) s.start(at);
  let current: TunnelAct = act;

  return {
    fadeTo(target, t, dur = FADE) {
      hold(master.gain, t);
      master.gain.linearRampToValueAtTime(target ? TUNNEL_LEVEL : 0, t + dur);
    },
    setAct(next, t) {
      if (next === current) return;
      current = next;
      CHORDS[next].forEach((m, i) => voices[i].forEach(o => { hold(o.frequency, t); o.frequency.setTargetAtTime(hz(m), t, 0.45); }));
      hold(sub.frequency, t); sub.frequency.setTargetAtTime(hz(CHORDS[next][0] - 12), t, 0.45);
      hold(filter.frequency, t); filter.frequency.setTargetAtTime(CUTOFF[next], t, 0.8);
    },
    setScroll(speed, t, steady = false) {
      const s = steady ? 0 : Math.min(1, Math.max(0, speed));
      hold(filter.frequency, t); filter.frequency.setTargetAtTime(CUTOFF[current] + s * 1500, t, s > 0 ? 0.12 : 0.6);
      hold(whoosh.gain, t); whoosh.gain.setTargetAtTime(s * 0.06, t, s > 0 ? 0.08 : 0.35);
      hold(whooshBand.frequency, t); whooshBand.frequency.setTargetAtTime(420 + s * 1800, t, 0.15);
    },
    cue(t) {
      // A bell from the top of the current chord, an octave up: three inharmonic partials, 5 ms attack, about 1.4 s decay.
      const f = hz(CHORDS[current][3] + 12);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(0.05, t + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      env.connect(bells);
      const partials: [number, number][] = [[1, 1], [2.76, 0.32], [5.4, 0.1]];
      partials.forEach(([ratio, level], k) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * ratio;
        const g = ctx.createGain(); g.gain.value = level;
        o.connect(g); g.connect(env);
        o.start(t); o.stop(t + 1.5);
        if (k === 0) o.onended = () => { o.disconnect(); g.disconnect(); env.disconnect(); };
        else o.onended = () => { o.disconnect(); g.disconnect(); };
      });
    },
    stop(t) {
      for (const s of sources) { try { s.stop(t); } catch { /* already stopped */ } }
      const done = () => { for (const n of nodes) n.disconnect(); };
      sources[0].onended = done;
    },
  };
}

/**
 * The page side: one AudioContext, created on the first enable() (which must come from a click).
 * It runs only while sound is on, the tab is visible and the hero is in view; otherwise it fades out and suspends.
 */
export class TunnelAudio {
  private ctx: AudioContext | null = null;
  private graph: TunnelGraph | null = null;
  private on = false;
  private visible = true;
  private inView = true;
  private running = false;
  private lastWindow = '';
  private lastCue = -Infinity;
  private lastY = 0;
  private lastT = 0;
  private suspendTimer = 0;
  private scrollTimer = 0;
  private cleanups: (() => void)[] = [];
  private disposed = false;

  /** `root` wraps the hero (data-act on the section, data-window on the scene). */
  constructor(private root: HTMLElement) {}

  get enabled() { return this.on; }

  /** Call from a click handler. Creates the context on first use. Returns false if WebAudio is missing. */
  enable(): boolean {
    if (this.disposed) return false;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor({ latencyHint: 'playback' });
      this.graph = buildTunnelGraph(this.ctx, this.readAct());
      this.lastWindow = this.readWindow();
      this.listen();
    }
    this.on = true;
    this.update();
    return true;
  }

  disable() { this.on = false; this.update(); }

  dispose() {
    this.disposed = true;
    window.clearTimeout(this.suspendTimer); window.clearTimeout(this.scrollTimer);
    for (const off of this.cleanups) off();
    this.cleanups = [];
    const ctx = this.ctx;
    if (ctx && this.graph) { this.graph.stop(ctx.currentTime); }
    this.graph = null; this.ctx = null;
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {});
  }

  private readAct(): TunnelAct {
    const a = this.root.querySelector<HTMLElement>('[data-act]')?.dataset.act;
    return a === 'tunnel' || a === 'gallery' ? a : 'ring';
  }

  private readWindow() {
    return this.root.querySelector<HTMLElement>('[data-window]')?.dataset.window ?? '';
  }

  private listen() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    const onVisibility = () => { this.visible = !document.hidden; this.update(); };
    document.addEventListener('visibilitychange', onVisibility);
    this.visible = !document.hidden;
    this.cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));

    const io = new IntersectionObserver(([e]) => { this.inView = e.isIntersecting; this.update(); }, { threshold: 0 });
    io.observe(this.root);
    this.cleanups.push(() => io.disconnect());

    // The hero's act and the case-study window in front are both attributes the hero already writes.
    const mo = new MutationObserver(() => {
      const g = this.graph, ctx = this.ctx;
      if (!g || !ctx) return;
      g.setAct(this.readAct(), ctx.currentTime);
      const w = this.readWindow();
      if (w !== this.lastWindow) {
        this.lastWindow = w;
        const now = performance.now();
        if (w && this.running && now - this.lastCue > 1200) { this.lastCue = now; g.cue(ctx.currentTime + 0.02); }
      }
    });
    mo.observe(this.root, { subtree: true, attributes: true, attributeFilter: ['data-act', 'data-window'] });
    this.cleanups.push(() => mo.disconnect());

    this.lastY = window.scrollY; this.lastT = performance.now();
    const onScroll = () => {
      const now = performance.now(), y = window.scrollY;
      const dt = Math.max(16, now - this.lastT);
      const speed = Math.min(1, Math.abs(y - this.lastY) / dt / 3);
      this.lastY = y; this.lastT = now;
      const g = this.graph, ctx = this.ctx;
      if (!g || !ctx || !this.running) return;
      g.setScroll(speed, ctx.currentTime, reduce.matches);
      window.clearTimeout(this.scrollTimer);
      this.scrollTimer = window.setTimeout(() => { if (this.ctx && this.graph) this.graph.setScroll(0, this.ctx.currentTime); }, 140);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    this.cleanups.push(() => window.removeEventListener('scroll', onScroll));
  }

  private update() {
    const ctx = this.ctx, g = this.graph;
    if (!ctx || !g) return;
    const run = this.on && this.visible && this.inView;
    if (run === this.running) return;
    this.running = run;
    window.clearTimeout(this.suspendTimer);
    if (run) {
      void ctx.resume().then(() => { if (this.running && this.graph) this.graph.fadeTo(1, ctx.currentTime); }).catch(() => {});
    } else {
      g.fadeTo(0, ctx.currentTime);
      this.suspendTimer = window.setTimeout(() => { if (!this.running && ctx.state === 'running') void ctx.suspend().catch(() => {}); }, FADE * 1000 + 80);
    }
  }
}
