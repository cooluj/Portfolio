import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { caseStudies } from '../../data/work';
import { portfolioFeatured } from '../../data/portfolio';
import type { GalleryControls, GalleryEngine, GalleryState } from '../../visuals/gallery/GalleryEngine';
import '../../styles/gallery.css';

const titles = ['Find your people.', 'Find a way forward.', 'Make the invisible visible.', 'Leave your hands at rest.', 'See the hands behind it.'];
const objectNames = ['Connections, made visible', 'A path through possibility', 'A speculative pain map', 'A book that opens to you', 'The story inside an object'];

function Letters({ text }: { text: string }) {
  return <span aria-hidden="true">{Array.from(text).map((c, i) => <span className="gallery-letter" key={i} style={{ '--letter': i } as CSSProperties}>{c === ' ' ? '\u00a0' : c}</span>)}</span>;
}

export default function Gallery() {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<GalleryEngine | null>(null);
  const settings = useRef<GalleryControls>({ paused: false, wireframe: false, exploded: false });
  const [controls, setControls] = useState(settings.current);
  const [state, setState] = useState<GalleryState>({ progress: 0, active: 0, ready: false, renderer: 'webgl' });
  const [failed, setFailed] = useState(false);
  settings.current = controls;

  useEffect(() => {
    let cancelled = false;
    import('../../visuals/gallery/GalleryEngine').then(({ GalleryEngine }) => {
      if (cancelled || !host.current) return;
      try { engine.current = new GalleryEngine(host.current, () => settings.current, next => { if (!cancelled) setState(next); }); }
      catch (error) { console.error('Gallery could not initialize', error); setFailed(true); }
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; engine.current?.dispose(); engine.current = null; };
  }, []);

  const toggle = (key: keyof GalleryControls) => {
    const next = { ...settings.current, [key]: !settings.current[key] };
    settings.current = next; setControls(next); engine.current?.wake();
  };
  const travel = (progress: number) => {
    if (!root.current) return;
    const top = scrollY + root.current.getBoundingClientRect().top + progress * (root.current.offsetHeight - innerHeight);
    window.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const project = caseStudies[state.active], featured = portfolioFeatured.find(f => f.slug === project.slug)!;

  return <section className={`gallery-hero${failed ? ' gallery-failed' : ''}`} ref={root} aria-labelledby="gallery-name">
    <div className="gallery-sticky">
      <div className="gallery-sky" aria-hidden="true" />
      <div className="gallery-scene" ref={host} role="img" aria-label="An interactive three-dimensional gallery of Ujjawal’s projects, with an animated studio guide and five project sculptures" />
      <div className="gallery-vignette" aria-hidden="true" />

      <div className="gallery-topline"><span>Ujjawal Agrawal <i>/</i> Product designer & builder</span><span>Seattle, Washington</span></div>
      <div className="gallery-controls" aria-label="Gallery controls">
        <button type="button" onClick={() => toggle('paused')} aria-pressed={controls.paused}>{controls.paused ? 'Play motion' : 'Pause motion'}</button>
        <button type="button" onClick={() => toggle('wireframe')} aria-pressed={controls.wireframe}>Wireframe</button>
        <button type="button" onClick={() => toggle('exploded')} aria-pressed={controls.exploded}>{controls.exploded ? 'Reassemble' : 'Unfold space'}</button>
      </div>

      <div className="gallery-introduction" aria-hidden={state.progress > 0.22} {...{ inert: state.progress > 0.22 ? '' : undefined }}>
        <p className="gallery-small">A little curiosity. A lot of making.</p>
        <h1 id="gallery-name" aria-label="Ujjawal Agrawal"><span><Letters text="Ujjawal" /></span><span><Letters text="Agrawal" /></span></h1>
        <p className="gallery-intro-role">I research, design and build<br />the things I want to exist.</p>
        <button className="gallery-enter" type="button" onClick={() => travel(0.27)}><span className="gallery-enter-icon" aria-hidden="true"><i /><i /><i /></span>Enter the gallery</button>
      </div>

      <div className="gallery-project-caption" aria-live="polite" aria-hidden={state.progress < 0.15 || state.progress > 0.95} {...{ inert: state.progress < 0.15 || state.progress > 0.95 ? '' : undefined }}>
        <div key={project.slug} className="gallery-project-copy">
          <p className="gallery-small">{project.cat}</p>
          <h2>{project.title}</h2>
          <p className="gallery-project-line">{titles[state.active]}</p>
          <p className="gallery-project-description">{featured.call}</p>
          <Link to={`/work/${project.slug}`} className="gallery-case-link">Explore the case study</Link>
        </div>
      </div>

      <div className="gallery-outro" aria-hidden={state.progress < 0.88} {...{ inert: state.progress < 0.88 ? '' : undefined }}><p className="gallery-small">Research. Prototype. Build. Repeat.</p><p>From a question<br />to something<br /><em>you can use.</em></p><a href="#work">Look closer at the work</a></div>

      <div className="gallery-bottom">
        <div className="gallery-scene-caption"><span className="gallery-caps">{state.progress < 0.16 ? 'A world of work' : objectNames[state.active]}</span><span>{state.progress < 0.16 ? 'Scroll to step inside. Drag to look around.' : 'Scroll to move through the gallery.'}</span></div>
        <nav className="gallery-project-nav" aria-label="Explore projects in the gallery">
          {caseStudies.map((p, i) => <button type="button" key={p.slug} aria-current={state.progress > 0.18 && state.active === i ? 'step' : undefined} onClick={() => travel(0.24 + i * 0.124)}><span>{p.title}</span><i aria-hidden="true" /></button>)}
        </nav>
        <a className="gallery-skip" href="#work">Skip to case studies</a>
      </div>
      <div className="gallery-progress" aria-hidden="true"><span style={{ transform: `scaleX(${state.progress})` }} /></div>
      {!state.ready && !failed && <div className="gallery-loading" role="status"><span /><p>Opening a world of work</p></div>}
      {failed && <div className="gallery-unavailable"><p>The interactive gallery could not load.</p><a href="#work">Explore all five case studies</a></div>}
    </div>
  </section>;
}
