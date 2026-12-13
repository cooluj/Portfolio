import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { caseStudies } from '../../data/work';
import type { OrbitControls, OrbitEngine } from '../../visuals/OrbitEngine';
import { img } from './parts';
import '../../styles/orbit.css';

export default function Orbit() {
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef<OrbitEngine | null>(null);
  const [paused, setPaused] = useState(false);
  const [blueprint, setBlueprint] = useState(false);
  const controls = useRef<OrbitControls>({ paused: false, blueprint: false, held: false });
  controls.current.paused = paused;
  controls.current.blueprint = blueprint;

  useEffect(() => {
    let cancelled = false;
    import('../../visuals/OrbitEngine').then(({ OrbitEngine }) => {
      if (cancelled || !stage.current) return;
      try { engine.current = new OrbitEngine(stage.current, () => controls.current); }
      catch { /* The portrait and every project remain usable without WebGL. */ }
    }).catch(() => { /* Network failure keeps the HTML scene. */ });
    return () => { cancelled = true; engine.current?.dispose(); engine.current = null; };
  }, []);

  const hold = (held: boolean) => { controls.current.held = held; engine.current?.wake(); };
  return (
    <section className="orbit-hero" aria-labelledby="orbit-title">
      <div className="orbit-ambient" aria-hidden="true" />
      <div className="orbit-intro">
        <p className="orbit-eyebrow">Ujjawal Agrawal <span className="orbit-location">Seattle, WA</span></p>
        <h1 id="orbit-title">Human first.<br /><span>Made real.</span></h1>
        <p className="orbit-lede">I’m a product designer who builds what he imagines. Research, thoughtful interfaces, and the code that brings them to life.</p>
        <p className="orbit-proof">UW Human Centered Design & Engineering.<br />Founder of Eventully. Previously at Superpowr.ai.</p>
        <div className="orbit-ctas">
          <a href="#work" className="orbit-primary">Explore my work</a>
          <a href="#about" className="orbit-about">A little about me</a>
        </div>
      </div>
      <div className="orbit-world">
        <div className="orbit-stage" ref={stage} role="group" aria-label="A universe of five projects around Ujjawal’s portrait">
          <div className="orbit-fallback-stars" aria-hidden="true" />
          <div className="orbit-fallback-globe" aria-hidden="true"><span /><span /><span /><i /><i /><i /></div>
          <div className="orbit-fallback-ring" aria-hidden="true"><span /><span /></div>
          <figure className="orbit-portrait">
            <img src={img('portrait-kerry-park-640.webp')} width={640} height={637} alt="Ujjawal Agrawal at Kerry Park in Seattle" {...{ fetchpriority: 'high' }} />
            <figcaption>Hey, I’m Ujjawal.<span>Designer. Builder. Curious human.</span></figcaption>
          </figure>
          {caseStudies.map((project, i) => (
            <Link to={`/work/${project.slug}`} key={project.slug} className={`orbit-project orbit-p${i}`} data-project={project.slug}
              onMouseEnter={() => hold(true)} onMouseLeave={() => hold(false)} onFocus={() => hold(true)} onBlur={() => hold(false)}>
              <span className="orbit-project-media"><img src={img(project.thumb.src)} alt="" loading="eager" style={{ objectPosition: project.thumb.pos }} /></span>
              <span className="orbit-project-title">{project.title}</span>
            </Link>
          ))}
        </div>
        <div className="orbit-world-controls" aria-label="Scene controls">
          <span className="orbit-live-label">My little universe</span>
          <div>
            <button type="button" aria-label="Rotate projects left" onClick={() => engine.current?.turn(-1)}>←</button>
            <button type="button" aria-label={paused ? 'Play orbit animation' : 'Pause orbit animation'} aria-pressed={paused} onClick={() => { setPaused(!paused); engine.current?.wake(); }}>{paused ? 'Play' : 'Pause'}</button>
            <button type="button" aria-label="Show wireframe scene" aria-pressed={blueprint} onClick={() => { setBlueprint(!blueprint); engine.current?.wake(); }}>Wireframe</button>
            <button type="button" aria-label="Rotate projects right" onClick={() => engine.current?.turn(1)}>→</button>
          </div>
        </div>
      </div>
      <div className="orbit-footnote"><span>Research → Design → Build</span><span>Five projects. Many ways of thinking.</span><a href="#work">Scroll to discover <span aria-hidden="true">↓</span></a></div>
    </section>
  );
}
