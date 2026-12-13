import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { portfolioFeatured } from '../../data/portfolio';
import '../../styles/exhibit.css';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const editorial = [
  { color: '#a697e3', tag: 'Community, discovered.', question: '1,231 organizations. One discovery problem.', detail: 'Research revealed two ways to choose. I built search for students with a goal, and guided recommendations for those still exploring.', tools: ['Research', 'Interaction design', 'Full-stack development'], note: 'Built product · interface capture', image: 'eventully-landing.webp' },
  { color: '#e6c66f', tag: 'Clarity at the first step.', question: 'A product’s potential means little if people get stuck.', detail: 'I redesigned the landing page and testing flow, then built the front-end with engineering. The work connected research, information architecture and production interfaces.', tools: ['Product design', 'Design systems', 'Front-end development'], note: 'Redesigned homepage · production capture', image: 'superpowr-dark.webp' },
  { color: '#e68d80', tag: 'Beyond what we can see.', question: 'What if a patient can’t tell you what hurts?', detail: 'At FigBuild, our team explored a speculative clinical workflow. I designed the dashboard and built the high-fidelity prototype for the clinician on the other side of the room.', tools: ['Speculative design', 'Clinical workflow', 'Figma prototype'], note: 'Speculative concept · Figma prototype', image: 'painsights-scan.webp' },
  { color: '#d2b38d', tag: 'Comfort, by design.', question: 'Turn the page. Stay comfortable.', detail: 'A ceiling-projected reading experience, controlled by voice and gesture. We tested the behavior with a Wizard of Oz setup and three participants.', tools: ['Behavioral prototyping', 'Voice & gesture', 'Usability testing'], note: 'Original photo · behavioral prototype', image: 'ebook-ceiling-projection.webp' },
  { color: '#a6bfa0', tag: 'Objects with a story.', question: 'Meet the maker. Find meaning in the object.', detail: 'A handmade marketplace concept that brings the maker, materials and product details into the path to purchase. A full IBM course capstone, from the brief to an interactive prototype.', tools: ['Information architecture', 'Visual design', 'Commerce prototype'], note: 'Course concept · original Figma screen', image: 'artisan-cover.webp' },
];

function Compare() {
  const [split, setSplit] = useState(72);
  return <div className="exhibit-compare" style={{ '--split': `${split}%` } as CSSProperties}>
    <img src={img('superpowr-landing-before.webp')} alt="Superpowr’s original landing page before the redesign" loading="lazy" />
    <div className="exhibit-compare-after"><img src={img('superpowr-dark.webp')} alt="Superpowr’s redesigned landing page in dark mode" loading="lazy" /></div>
    <span className="exhibit-before">Before</span><span className="exhibit-after">After</span>
    <div className="exhibit-compare-line" aria-hidden="true"><span>Compare</span></div>
    <input type="range" min={5} max={95} value={split} onChange={e => setSplit(Number(e.target.value))} aria-label="Compare the Superpowr homepage before and after the redesign" />
  </div>;
}

/** Each project has a distinct entrance, a readable hold, and an exit tied to actual scroll distance. */
export default function Exhibit() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current; if (!el) return;
    const articles = [...el.querySelectorAll<HTMLElement>('.exhibit-chapter')];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const draw = () => {
      frame = 0;
      articles.forEach(article => {
        const box = article.getBoundingClientRect();
        const mobile = innerWidth < 850 || innerHeight < 650;
        const p = Math.min(1, Math.max(0, (innerHeight * 0.8 - box.top) / (box.height + innerHeight * 0.25)));
        const enter = reduced.matches ? 1 : Math.min(1, p / 0.29);
        const exit = reduced.matches || mobile || article.contains(document.activeElement) ? 0 : Math.max(0, (p - 0.79) / 0.21);
        article.style.setProperty('--ex-enter', enter.toFixed(4));
        article.style.setProperty('--ex-exit', exit.toFixed(4));
        article.style.setProperty('--ex-p', reduced.matches ? '0.5' : p.toFixed(4));
        article.style.setProperty('--ex-shift', reduced.matches || mobile ? '0px' : `${(p - 0.5) * 130}px`);
        const words = [...article.querySelectorAll<HTMLElement>('.exhibit-word')];
        words.forEach((word, i) => { const fill = reduced.matches ? 1 : Math.min(1, Math.max(0, (p - 0.12 - i / words.length * 0.2) * 6)); word.style.setProperty('--word-fill', fill.toFixed(4)); });
      });
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(draw); };
    addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); reduced.addEventListener('change', queue); el.addEventListener('focusin', queue); draw();
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', queue); removeEventListener('resize', queue); reduced.removeEventListener('change', queue); el.removeEventListener('focusin', queue); };
  }, []);

  return <div className="exhibits" ref={root}>{portfolioFeatured.map((f, i) => {
    const e = editorial[i];
    return <article key={f.slug} className="exhibit-chapter" data-project={f.slug} style={{ '--ex-accent': e.color, '--ex-enter': 1, '--ex-exit': 0, '--ex-p': 0.5 } as CSSProperties} aria-labelledby={`exhibit-${f.slug}`}>
      <div className="exhibit-sticky">
        <span className="exhibit-ghost" aria-hidden="true">{f.title}</span>
        <div className="exhibit-story">
          <p className="exhibit-kicker">{e.tag}</p>
          <h3 id={`exhibit-${f.slug}`}><Link to={`/work/${f.slug}`}>{f.title}</Link></h3>
          <p className="exhibit-question">{e.question.split(' ').map((word, n) => <span className="exhibit-word" key={n}>{word}{' '}</span>)}</p>
          <p className="exhibit-detail">{e.detail}</p>
          <Link className="exhibit-link" to={`/work/${f.slug}`}>Explore the case study<span className="exhibit-link-line" aria-hidden="true" /></Link>
        </div>
        <div className="exhibit-art">
          <div className="exhibit-aura" aria-hidden="true" />
          <figure className="exhibit-figure">
            {i === 1 ? <Compare /> : <Link className="exhibit-image-link" to={`/work/${f.slug}`} tabIndex={-1} aria-hidden="true"><img src={img(e.image)} alt="" loading="lazy" style={{ objectPosition: i === 4 ? '50% 0%' : f.image.pos }} /></Link>}
            {i === 3 && <div className="exhibit-photo-inset" aria-hidden="true"><img src={img('ebook-control-setup.webp')} alt="" loading="lazy" /></div>}
            <figcaption><span>{e.note}</span><span>{f.kicker.split('·')[0]}</span></figcaption>
          </figure>
          <ul className="exhibit-disciplines" aria-label={`${f.title} disciplines`}>{e.tools.map(t => <li key={t}>{t}</li>)}</ul>
        </div>
      </div>
    </article>;
  })}</div>;
}
