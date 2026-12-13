/**
 * Sound for the tunnel hero: Ujjawal's own instrumental loop of "Roi" (Videoclub, slowed and reverbed) as a quiet bed,
 * muffled to a hum while the page is still and opening up as the visitor scrolls faster, plus one soft bell when a
 * case-study window comes to the front.
 *
 * On by default, but nothing exists before the visitor's first click, tap or key press: no AudioContext, no fetch,
 * no warnings. Then it fades in from silence over about three seconds to a low level.
 *
 * buildBedGraph is pure (any BaseAudioContext, every change scheduled at a given time), so the same graph renders
 * offline for checking levels. TunnelAudio wires it to the page.
 */

export type TunnelAct = 'ring' | 'tunnel' | 'gallery';

export const BED_URL = `${import.meta.env.BASE_URL}audio/roi-instrumental-loop.m4a`;

/**
 * Master gain at full level. The file sits near -20 LUFS with peaks near -4.5 dBFS, so this lands the bed around
 * -29 LUFS with true peaks near -14 dBFS (see the offline check).
 */
export const BED_LEVEL = 0.32;
/** Fade in from silence when sound starts or is turned back on, in seconds. */
export const FADE_IN = 3;
/** Fade out when muted or the tab is hidden, in seconds. */
export const FADE_OUT = 0.5;
/** Past the hero (About and below) the bed drops to about half. */
export const AWAY_LEVEL = 0.5;

/** Low-pass resting point per act, in Hz: a hum outside, a touch more open in the tunnel. */
const CUTOFF: Record<TunnelAct, number> = { ring: 340, tunnel: 520, gallery: 430 };
/** Fully open, at a fast scroll. */
const OPEN = 11000;

export type BedGraph = {
  /** Fade the master from wherever it is to on (1) or off (0), starting at `at`. */
  fadeTo(target: 0 | 1, at: number, dur?: number): void;
  /** Small shift of the filter's resting point per act. */
  setAct(act: TunnelAct, at: number): void;
  /** Scroll speed 0 to 1 opens the low-pass. With `steady` (reduced motion) the filter does not move. */
  setScroll(speed: number, at: number, steady?: boolean): void;
  /** In the hero (true) at full level, past it (false) at about half. */
  setNear(near: boolean, at: number): void;
  /** One soft, short bell, well under the music. */
  cue(at: number): void;
  /** Stop the loop at `at` and disconnect every node once it has ended. */
  stop(at: number): void;
};

function hold(p: AudioParam, at: number) {
  // Freeze the param at its value at `at`, so a new ramp starts from where it is (Firefox lacks cancelAndHoldAtTime).
  if (typeof p.cancelAndHoldAtTime === 'function') p.cancelAndHoldAtTime(at);
  else { const v = p.value; p.cancelScheduledValues(at); p.setValueAtTime(v, at); }
}

/** An ease-in that stays near silence for the first half second and lands flat: smoothstep to the power 1.5. */
export function fadeShape(x: number) {
  const s = x * x * (3 - 2 * x);
  return s ** 1.5;
}

export function buildBedGraph(ctx: BaseAudioContext, buffer: AudioBuffer, act: TunnelAct = 'ring', at = ctx.currentTime): BedGraph {
  const nodes: AudioNode[] = [];
  const node = <N extends AudioNode>(n: N) => { nodes.push(n); return n; };
  const gain = (v: number) => { const g = node(ctx.createGain()); g.gain.value = v; return g; };

  // loop -> low-pass -> near/away -> master -> out
  const master = gain(0);
  master.connect(ctx.destination);
  const near = gain(1);
  near.connect(master);
  const filter = node(ctx.createBiquadFilter());
  filter.type = 'lowpass'; filter.Q.value = 0.7; filter.frequency.setValueAtTime(CUTOFF[act], at);
  filter.connect(near);

  const bed = node(ctx.createBufferSource());
  bed.buffer = buffer; bed.loop = true;
  bed.connect(filter);

  // Bells: a short, dark echo so they bloom a little, then straight into the master next to the music.
  const bells = gain(1);
  const echoIn = gain(0.25);
  const delay = node(ctx.createDelay(1)); delay.delayTime.value = 0.38;
  const echoTone = node(ctx.createBiquadFilter()); echoTone.type = 'lowpass'; echoTone.frequency.value = 1600;
  const feedback = gain(0.3);
  bells.connect(master); bells.connect(echoIn);
  echoIn.connect(delay); delay.connect(echoTone); echoTone.connect(feedback); feedback.connect(delay); echoTone.connect(master);

  bed.start(at);
  let current: TunnelAct = act;
  let opened = 0;
  const rest = () => CUTOFF[current];

  return {
    fadeTo(target, t, dur = target ? FADE_IN : FADE_OUT) {
      const p = master.gain;
      const from = Math.min(p.value, BED_LEVEL);
      hold(p, t);
      if (!target) { p.linearRampToValueAtTime(0, t + dur); return; }
      // Short linear segments along the curve: unlike setValueCurveAtTime, a mute in the middle can cut in anywhere.
      const steps = 24;
      for (let i = 1; i <= steps; i++) p.linearRampToValueAtTime(from + (BED_LEVEL - from) * fadeShape(i / steps), t + (dur * i) / steps);
    },
    setAct(next, t) {
      if (next === current) return;
      current = next;
      if (opened > 0) return;
      hold(filter.frequency, t); filter.frequency.setTargetAtTime(rest(), t, 0.9);
    },
    setScroll(speed, t, steady = false) {
      if (steady) return;
      const s = Math.min(1, Math.max(0, speed));
      opened = s;
      // Exponential in pitch, so a little speed already lifts the hum and a fast flick opens it all the way.
      const f = rest() * (OPEN / rest()) ** s;
      hold(filter.frequency, t); filter.frequency.setTargetAtTime(f, t, s > 0 ? 0.12 : 0.7);
    },
    setNear(isNear, t) {
      hold(near.gain, t); near.gain.setTargetAtTime(isNear ? 1 : AWAY_LEVEL, t, 0.5);
    },
    cue(t) {
      // Three inharmonic partials around 1.1 kHz, 6 ms attack, about 1.3 s decay. Peak near -38 dBFS at full level.
      const f = 1108.7;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(0.03, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      env.connect(bells);
      const partials: [number, number][] = [[1, 1], [2.76, 0.28], [5.4, 0.08]];
      partials.forEach(([ratio, level], k) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * ratio;
        const g = ctx.createGain(); g.gain.value = level;
        o.connect(g); g.connect(env);
        o.start(t); o.stop(t + 1.4);
        o.onended = () => { o.disconnect(); g.disconnect(); if (k === 0) env.disconnect(); };
      });
    },
    stop(t) {
      bed.onended = () => { for (const n of nodes) n.disconnect(); };
      try { bed.stop(t); } catch { /* already stopped */ }
    },
  };
}

export type SoundState = 'waiting' | 'loading' | 'playing' | 'muted' | 'error';

const ACTIVATION = ['pointerdown', 'keydown', 'touchend', 'click'] as const;

/**
 * The page side. Starts on the first user activation unless muted; runs while not muted and the tab is visible;
 * drops to about half past the hero; everything stops and closes on dispose (leaving the home page).
 */
export class TunnelAudio {
  private ctx: AudioContext | null = null;
  private graph: BedGraph | null = null;
  private abort: AbortController | null = null;
  private muted: boolean;
  private visible = true;
  private near = true;
  private running = false;
  private state: SoundState = 'waiting';
  private lastWindow = '';
  private lastCue = -Infinity;
  private lastY = 0;
  private lastT = 0;
  private suspendTimer = 0;
  private scrollTimer = 0;
  private cleanups: (() => void)[] = [];
  private armed = false;
  private disposed = false;

  /**
   * `root` wraps the hero (data-act on the section, data-window on the scene). `skip` matches controls that handle
   * their own click (the sound toggle), so their press is not also read as "start".
   */
  constructor(private root: HTMLElement, muted: boolean, private onState: (s: SoundState) => void, private skip = '') {
    this.muted = muted;
    this.state = muted ? 'muted' : 'waiting';
    this.arm();
  }

  private emit(s: SoundState) { if (s !== this.state) { this.state = s; this.onState(s); } }

  /** Listen for the first click, tap or key press. Nothing else is created until then. */
  private arm() {
    if (this.armed || this.disposed) return;
    this.armed = true;
    for (const type of ACTIVATION) window.addEventListener(type, this.onActivate, true);
  }

  private disarm() {
    if (!this.armed) return;
    this.armed = false;
    for (const type of ACTIVATION) window.removeEventListener(type, this.onActivate, true);
  }

  private onActivate = (e: Event) => {
    if (this.muted || this.disposed) return;
    if (this.skip && e.target instanceof Element && e.target.closest(this.skip)) return;
    // Only a real activation lets audio start; checking first keeps the browser from warning about a blocked context.
    const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
    if (ua && !ua.isActive) return;
    this.start();
  };

  /** Call from a click handler (or an activation). Returns false if WebAudio is missing. */
  setMuted(muted: boolean): boolean {
    if (this.disposed) return false;
    this.muted = muted;
    if (!muted && !this.ctx) return this.start();
    if (muted && !this.ctx) { this.emit('muted'); return true; }
    this.update();
    return true;
  }

  private start(): boolean {
    if (this.ctx) { this.update(); return true; }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) { this.disarm(); this.emit('error'); return false; }
    let ctx: AudioContext;
    try { ctx = new Ctor({ latencyHint: 'playback', sampleRate: 44100 }); }
    catch { try { ctx = new Ctor({ latencyHint: 'playback' }); } catch { this.disarm(); this.emit('error'); return false; } }
    this.ctx = ctx;
    this.listen();
    this.update();
    void this.load(ctx);
    return true;
  }

  private async load(ctx: AudioContext) {
    this.emit('loading');
    const abort = new AbortController();
    this.abort = abort;
    try {
      const res = await fetch(BED_URL, { signal: abort.signal });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.arrayBuffer();
      const buffer = await new Promise<AudioBuffer>((resolve, reject) => {
        // The callback form also works in older Safari, where decodeAudioData does not return a promise.
        const p = ctx.decodeAudioData(data, resolve, reject);
        if (p && typeof p.catch === 'function') p.catch(reject);
      });
      if (this.disposed || this.ctx !== ctx) return;
      this.graph = buildBedGraph(ctx, buffer, this.readAct());
      this.graph.setNear(this.near, ctx.currentTime);
      this.lastWindow = this.readWindow();
      this.running = false;
      this.update();
    } catch {
      if (this.disposed) return;
      this.emit('error');
      this.dispose();
    } finally {
      if (this.abort === abort) this.abort = null;
    }
  }

  dispose() {
    this.disposed = true;
    this.disarm();
    this.abort?.abort(); this.abort = null;
    window.clearTimeout(this.suspendTimer); window.clearTimeout(this.scrollTimer);
    for (const off of this.cleanups) off();
    this.cleanups = [];
    const ctx = this.ctx;
    if (ctx && this.graph) this.graph.stop(ctx.currentTime);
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

    const io = new IntersectionObserver(([e]) => {
      this.near = e.isIntersecting;
      if (this.graph && this.ctx) this.graph.setNear(this.near, this.ctx.currentTime);
    }, { threshold: 0 });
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
      if (!g || !ctx || !this.running || reduce.matches) return;
      g.setScroll(speed, ctx.currentTime);
      window.clearTimeout(this.scrollTimer);
      this.scrollTimer = window.setTimeout(() => { if (this.ctx && this.graph) this.graph.setScroll(0, this.ctx.currentTime); }, 140);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    this.cleanups.push(() => window.removeEventListener('scroll', onScroll));
  }

  private update() {
    const ctx = this.ctx;
    if (!ctx) return;
    const run = !this.muted && this.visible;
    // Keep listening until the context really runs (some browsers only allow it on a later gesture).
    if (run && ctx.state !== 'running') { void ctx.resume().catch(() => {}); this.arm(); }
    if (!this.graph) { if (this.muted) this.emit('muted'); return; }
    if (run === this.running) { if (run && ctx.state === 'running') this.disarm(); return; }
    this.running = run;
    window.clearTimeout(this.suspendTimer);
    if (run) {
      this.emit('playing');
      void ctx.resume().then(() => {
        if (!this.running || !this.graph || this.ctx !== ctx) return;
        this.disarm();
        this.graph.fadeTo(1, ctx.currentTime);
      }).catch(() => {});
    } else {
      if (this.muted) this.emit('muted');
      this.graph.fadeTo(0, ctx.currentTime);
      this.suspendTimer = window.setTimeout(() => {
        if (!this.running && this.ctx === ctx && ctx.state === 'running') void ctx.suspend().catch(() => {});
      }, FADE_OUT * 1000 + 80);
    }
  }
}
