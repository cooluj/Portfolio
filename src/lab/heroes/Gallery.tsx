import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { caseStudies } from '../../data/work';
import { portfolioFeatured } from '../../data/portfolio';
import { ACTS, actAt, type Act } from '../../visuals/gallery/acts';
import type { GalleryControls, GalleryEngine, GalleryState } from '../../visuals/gallery/GalleryEngine';
import '../../styles/gallery.css';

const n = caseStudies.length;
const pad = (i: number) => String(i).padStart(2, '0');
const lines: Record<string, string> = {
  eventully: 'Find your people.',
  superpowr: 'Find a way forward.',
  painsights: 'Make the invisible visible.',
  'hands-free-reading': 'Leave your hands at rest.',
  artisancrafts: 'See the hands behind it.',
};
const countWord = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'][n] ?? String(n);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The scroll progress at the centre of project stop i; the gallery act is split into equal stops. */
const stopAt = (i: number) => ACTS.gallery[0] + (i + 0.5) / n * (ACTS.gallery[1] - ACTS.gallery[0]);
const asset = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const caseHref = (slug: string) => `${import.meta.env.BASE_URL}work/${slug}`;
const reduceQuery = '(prefers-reduced-motion: reduce)';

function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch { return false; }
}

function Letters({ text }: { text: string }) {
  return <span aria-hidden="true">{Array.from(text).map((c, i) => <span className="gallery-letter" key={i} style={{ '--letter': i } as CSSProperties}>{c === ' ' ? ' ' : c}</span>)}</span>;
}

/** Each "·" part stays on one line (with its dot), so a kicker never wraps with a lone word or a leading dot. */
const kickerParts = (text: string) => {
  const parts = text.split(' · ');
  return parts.map((p, i) => (
    <span key={i}>
      <span className="gallery-card-kicker-part">{p}{i < parts.length - 1 ? ' ·' : ''}</span>{i < parts.length - 1 ? ' ' : ''}
    </span>
  ));
};

/** The reel-style title card: number, very large title, one line, and two ways in. */
function CardBody({ index }: { index: number }) {
  const project = caseStudies[index];
  const featured = portfolioFeatured.find(f => f.slug === project.slug);
  return <>
    <p className="gallery-card-index"><b>{pad(index + 1)}</b> / {pad(n)}</p>
    <h2 className="gallery-card-title">{project.title}</h2>
    <p className="gallery-card-kicker">{kickerParts(featured?.kicker ?? project.cat)}</p>
    {lines[project.slug] && <p className="gallery-card-line">{lines[project.slug]}</p>}
    <div className="gallery-card-links">
      <Link to={`/work/${project.slug}`} aria-label={`Step inside ${project.title}`}>Step inside <span aria-hidden="true">→</span></Link>
      <a href={caseHref(project.slug)} target="_blank" rel="noopener" aria-label={`Open in a new tab: ${project.title}`}>Open in a new tab <span aria-hidden="true">↗</span></a>
    </div>
  </>;
}

function Intro() {
  return <>
    <p className="gallery-small">A little curiosity. A lot of making.</p>
    <h1 id="gallery-name" aria-label="Ujjawal Agrawal"><span><Letters text="Ujjawal" /></span><span><Letters text="Agrawal" /></span></h1>
    <p className="gallery-intro-role">I research, design and build<br />the things I want to exist.</p>
  </>;
}

function Topline() {
  return <p className="gallery-topline"><span>Ujjawal Agrawal</span><i aria-hidden="true">/</i><span>Product designer &amp; builder</span></p>;
}

export default function Gallery() {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<GalleryEngine | null>(null);
  const navRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const settings = useRef<GalleryControls>({ paused: false, wireframe: false, exploded: false });
  const [controls, setControls] = useState(settings.current);
  const [state, setState] = useState<GalleryState>({ progress: 0, active: 0, ready: false, renderer: 'webgl' });
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia(reduceQuery).matches);
  const [webgl] = useState(canUseWebGL);
  const [view, setView] = useState<{ act: Act; stop: number }>({ act: 'ring', stop: 0 });
  // The stop a keyboard user asked for: its card is live (and next in the tab order) before the scroll arrives.
  const [intent, setIntent] = useState<number | null>(null);
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  settings.current = controls;
  const still = reduced || !webgl || failed;

  useEffect(() => {
    const media = matchMedia(reduceQuery);
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    if (still) return;
    let cancelled = false;
    import('../../visuals/gallery/GalleryEngine').then(({ GalleryEngine }) => {
      if (cancelled || !host.current) return;
      try { engine.current = new GalleryEngine(host.current, () => settings.current, next => { if (!cancelled) setState(next); }, slug => navigateRef.current(`/work/${slug}`)); }
      catch (error) { console.error('Gallery could not initialize', error); setFailed(true); }
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; engine.current?.dispose(); engine.current = null; };
  }, [still]);

  // The DOM layer reads the same scroll progress and act ranges as the camera, straight from the page,
  // so the title cards stay right even before the engine reports or when it never loads.
  useEffect(() => {
    const el = root.current;
    if (still || !el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = clamp01(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - innerHeight));
      const { act, local } = actAt(p);
      const [t0, t1] = ACTS.tunnel, ringEnd = ACTS.ring[1], tunnel = clamp01((p - t0) / (t1 - t0));
      const s = el.style;
      s.setProperty('--dom-p', p.toFixed(4));
      s.setProperty('--dom-intro', smooth(ringEnd * 0.3, ringEnd * 0.95, p).toFixed(3));
      s.setProperty('--dom-cue', (1 - smooth(0.005, ringEnd * 0.5, p)).toFixed(3));
      s.setProperty('--dom-tunnel', (smooth(0.08, 0.3, tunnel) * (1 - smooth(0.72, 0.94, tunnel))).toFixed(3));
      // The card comes in as the veil from the core clears, so its text never sits over the bright bloom.
      s.setProperty('--dom-card', smooth(ACTS.gallery[0] + 0.012, ACTS.gallery[0] + 0.034, p).toFixed(3));
      const stop = act === 'gallery' ? Math.min(n - 1, Math.floor(local * n)) : 0;
      setView(v => (v.act === act && v.stop === stop ? v : { act, stop }));
      setIntent(i => (i !== null && act === 'gallery' && stop === i ? null : i));
    };
    // Scrolling by hand cancels a pending keyboard stop.
    const cancel = () => setIntent(null);
    addEventListener('wheel', cancel, { passive: true });
    addEventListener('touchstart', cancel, { passive: true });
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', queue); removeEventListener('resize', queue); removeEventListener('wheel', cancel); removeEventListener('touchstart', cancel); };
  }, [still]);

  const toggle = (key: keyof GalleryControls) => {
    const next = { ...settings.current, [key]: !settings.current[key] };
    settings.current = next; setControls(next); engine.current?.wake();
  };
  const travel = (progress: number) => {
    if (!root.current) return;
    const top = scrollY + root.current.getBoundingClientRect().top + progress * (root.current.offsetHeight - innerHeight);
    window.scrollTo({ top, behavior: matchMedia(reduceQuery).matches ? 'auto' : 'smooth' });
  };
  const inGallery = view.act === 'gallery' || intent !== null;
  const stop = intent ?? view.stop;
  const goTo = (i: number) => { if (!(view.act === 'gallery' && view.stop === i)) { setIntent(i); travel(stopAt(i)); } };
  const navKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
    if (next === null) return;
    e.preventDefault();
    navRefs.current[(next + n) % n]?.focus();
  };

  if (still) {
    return <section className="gallery-hero" data-mode="still" ref={root} aria-labelledby="gallery-name">
      <div className="gallery-still">
        <div className="gallery-sky" aria-hidden="true" />
        <div className="gallery-hud"><Topline /><a className="gallery-skip" href="#work">Skip to case studies</a></div>
        <div className="gallery-introduction"><Intro /></div>
        <p className="gallery-still-label gallery-small">{countWord} projects, in order</p>
        <ol className="gallery-still-list">
          {caseStudies.map((p, i) => {
            const f = portfolioFeatured.find(x => x.slug === p.slug);
            return <li key={p.slug} className="gallery-card gallery-card-still">
              {f && <div className="gallery-card-image"><img src={asset(f.image.src)} alt="" loading="lazy" decoding="async" style={{ objectPosition: f.image.pos }} /></div>}
              <CardBody index={i} />
            </li>;
          })}
        </ol>
      </div>
    </section>;
  }

  const tabStop = inGallery ? stop : 0;
  return <section className="gallery-hero" data-mode="story" data-act={intent !== null ? 'gallery' : view.act} data-intent={intent !== null ? '' : undefined} ref={root} aria-labelledby="gallery-name">
    <div className="gallery-sticky">
      <div className="gallery-sky" aria-hidden="true" />
      <div className="gallery-scene" ref={host} role="img" aria-label={`A three-dimensional scroll sequence: a ring of Ujjawal’s project screens and GIF loops he picked, in a starfield, a tunnel through them with a preview window for each project, and a curved gallery with one stop for each of the ${n} projects.`} />
      <div className="gallery-vignette" aria-hidden="true" />
      <div className="gallery-scrim gallery-scrim-floor" aria-hidden="true" />
      <div className="gallery-scrim gallery-scrim-card" aria-hidden="true" />

      {/* Lands on the first stop and moves focus to its nav button, so the next Tab reaches the card links (href is the no-JS fallback). */}
      <a className="gallery-skip" href="#work" onClick={e => { e.preventDefault(); setIntent(0); travel(stopAt(0)); navRefs.current[0]?.focus({ preventScroll: true }); }}>Skip to case studies</a>
      <div className="gallery-hud">
        <Topline />
        <div className="gallery-controls" role="group" aria-label="Gallery controls">
          <button type="button" onClick={() => toggle('paused')} aria-pressed={controls.paused}>{controls.paused ? 'Play motion' : 'Pause motion'}</button>
          <button type="button" onClick={() => toggle('wireframe')} aria-pressed={controls.wireframe}>Wireframe</button>
          <button type="button" onClick={() => toggle('exploded')} aria-pressed={controls.exploded}>{controls.exploded ? 'Reassemble' : 'Unfold space'}</button>
        </div>
      </div>

      <div className="gallery-introduction"><Intro /></div>
      <p className="gallery-cue" aria-hidden="true"><i />Scroll to enter</p>

      <div className="gallery-tunnel-line">
        <p className="gallery-small">{countWord} projects</p>
        <p>Scroll, and they<br />move with you.</p>
      </div>

      <nav className="gallery-project-nav" aria-label="Project stops">
        {caseStudies.map((p, i) => <button type="button" key={p.slug} ref={el => { navRefs.current[i] = el; }} tabIndex={i === tabStop ? 0 : -1}
          aria-current={inGallery && stop === i ? 'step' : undefined} aria-describedby="gallery-nav-hint"
          data-window={!inGallery && state.window === i ? '' : undefined}
          onFocus={() => goTo(i)} onClick={() => { setIntent(i); travel(stopAt(i)); }} onKeyDown={e => navKey(e, i)}>
          <b>{pad(i + 1)}</b>{' '}<span>{p.title}</span><i aria-hidden="true" />
        </button>)}
        <span className="gallery-nav-hint" id="gallery-nav-hint">Left and right arrows move between projects</span>
      </nav>

      <div className="gallery-card gallery-card-story" aria-hidden={!inGallery} {...{ inert: inGallery ? undefined : '' }}>
        <div key={caseStudies[stop].slug} className="gallery-card-copy"><CardBody index={stop} /></div>
      </div>
      <p className="gallery-sr" aria-live="polite" aria-atomic="true">{inGallery ? `Stop ${stop + 1} of ${n}: ${caseStudies[stop].title}` : ''}</p>

      <div className="gallery-progress" aria-hidden="true">
        <span />
        {[ACTS.tunnel[0], ACTS.gallery[0]].map(t => <i key={t} style={{ left: `${t * 100}%` }} />)}
      </div>
      {!state.ready && <div className="gallery-loading" role="status"><span /><p>Opening a world of work</p></div>}
    </div>
  </section>;
}
