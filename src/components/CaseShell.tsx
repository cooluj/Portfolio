import { Fragment, useId, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { caseStudies, type CaseStudy } from '../data/work';
import { prefersReducedMotion, useReveal } from './useReveal';
import { setPresenting, usePresenting } from './Presenter';

type HeaderProps = {
  slug: CaseStudy['slug'];
  lede: ReactNode;
  meta: { k: string; v: ReactNode }[];
  /** The hero capture, shown under the meta as part of the cover. */
  children?: ReactNode;
};

const LETTER_STAGGER = 30;

/** Splits a title into letter spans inside per-word overflow wrappers so each letter can rise in. */
function SplitTitle({ text }: { text: string }) {
  let i = 0;
  return (
    <>
      {text.split(' ').map((word, w) => (
        <Fragment key={w}>
          {w > 0 && <span className="cs-sp"> </span>}
          <span className="cs-w">
            {Array.from(word).map((ch, k) => (
              <span key={k} className="cs-l" style={{ '--i': i++ } as CSSProperties}>{ch}</span>
            ))}
          </span>
        </Fragment>
      ))}
    </>
  );
}

/** One rolling digit column: stacks 0..n and translates up to n once on mount. */
function Digit({ n }: { n: number }) {
  const stack = Array.from({ length: n + 1 }, (_, d) => d);
  return (
    <span className="cs-dig">
      <span className="cs-dig-roll" style={{ '--n': n } as CSSProperties}>
        {stack.map((d) => <span key={d}>{d}</span>)}
      </span>
    </span>
  );
}

/** Toggles presenter mode. A mouse click drops focus so Space then advances the story instead of pressing the button again. */
function PresentButton() {
  const on = usePresenting();
  const toggle = (e: MouseEvent<HTMLButtonElement>) => {
    setPresenting(!on);
    if (e.detail > 0) e.currentTarget.blur();
  };
  return (
    <button type="button" className="cs-present" aria-pressed={on} onClick={toggle} title="Present this case study (Shift+P)">
      <span className="cs-present-dot" aria-hidden="true" />
      Present
      <kbd aria-hidden="true">Shift P</kbd>
    </button>
  );
}

export function CaseHeader({ slug, lede, meta, children }: HeaderProps) {
  useReveal();
  const i = caseStudies.findIndex((c) => c.slug === slug);
  const c = caseStudies[i];
  const [still] = useState(() => prefersReducedMotion());
  const num = String(i + 1).padStart(2, '0');
  const total = String(caseStudies.length).padStart(2, '0');
  const letters = c.title.replace(/ /g, '').length;
  const ledeDelay = (letters - 1) * LETTER_STAGGER + 150;
  return (
    <header
      className={`cs-head${still ? ' is-still' : ''}${children ? ' has-cover' : ''}`}
      style={{ '--lede-delay': `${ledeDelay}ms` } as CSSProperties}
      data-beat="Cover"
      data-present-title={c.title}
    >
      <div className="cs-topline">
        <Link to={{ pathname: '/', hash: '#work' }} className="cs-back">
          <span aria-hidden="true">&larr;</span> All work
        </Link>
        <PresentButton />
      </div>
      <div className="cs-cover-text">
        <p className="index-label cs-count">
          <span className="sr-only">Case study {num} / {total}</span>
          <span aria-hidden="true">
            Case study {Array.from(num).map((d, k) => <Digit key={k} n={Number(d)} />)} / {total}
          </span>
        </p>
        <h1 className="cs-title" aria-label={c.title}>
          <span aria-hidden="true"><SplitTitle text={c.title} /></span>
        </h1>
        <p className="cs-lede">{lede}</p>
        <dl className="cs-meta">
          {meta.map((m) => (
            <div key={m.k}>
              <dt>{m.k}</dt>
              <dd>{m.v}</dd>
            </div>
          ))}
        </dl>
      </div>
      {children && <div className="cs-cover-media">{children}</div>}
    </header>
  );
}

/** The 30-second version: four short cells right under the cover (Problem, My role, What I did, Result). A <small> inside a value sets a quieter second line. */
export function AtAGlance({ items }: { items: { k: string; v: ReactNode }[] }) {
  const h = useId();
  return (
    <section className="glance rv" aria-labelledby={h} data-beat="At a glance">
      <h2 id={h} className="glance-h">
        <span>At a glance</span>
        <span className="glance-sub">The 30-second version</span>
      </h2>
      <dl className="glance-grid">
        {items.map((it) => (
          <div key={it.k}>
            <dt>{it.k}</dt>
            <dd>{it.v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const pad = (n: number | string) => (typeof n === 'number' ? String(n).padStart(2, '0') : n);

/**
 * One presentation slide: a numbered kicker, a statement headline a presenter can read aloud, then the body.
 * On wide screens a <Lead> placed first in the body sits beside the headline; everything after it runs full width.
 */
export function Beat({ n, kicker, title, children, id }: { n: number | string; kicker: string; title: ReactNode; children?: ReactNode; id?: string }) {
  const num = pad(n);
  const sid = id ?? `beat-${num}`;
  return (
    <section id={sid} className="beat rv" data-beat={kicker} data-n={num} aria-labelledby={`${sid}-h`}>
      <div className="beat-head">
        <p className="beat-kicker" aria-hidden="true">
          <span className="beat-n">{num}</span>
          <span className="beat-dot">·</span>
          <span>{kicker}</span>
        </p>
        <h2 id={`${sid}-h`} className="beat-title">
          <span className="sr-only">{num}, {kicker}: </span>
          {title}
        </h2>
      </div>
      {children && <div className="beat-body">{children}</div>}
    </section>
  );
}

/** The short body of a beat. Pass a string for one paragraph, or <p> elements for two. */
export function Lead({ children }: { children: ReactNode }) {
  return <div className="lead">{typeof children === 'string' ? <p>{children}</p> : children}</div>;
}

/** A quiet one-line caveat under a visual: method notes, honesty labels. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="beat-note">{children}</p>;
}

type DecisionOption = { name: string; note: string; chosen?: boolean };

/**
 * The call: the tension as a sentence, the options side by side (the chosen one ruled in ember), the reason underneath.
 * Inside a beat whose kicker is already "The call", the panel's own "The call" label is hidden.
 */
export function Decision({ question, options, because }: { question: ReactNode; options: DecisionOption[]; because: ReactNode }) {
  const h = useId();
  return (
    <div className="decision" role="group" aria-labelledby={h}>
      <p className="decision-k" aria-hidden="true">The call</p>
      <h3 id={h} className="decision-q">{question}</h3>
      <ul className="decision-opts" style={{ '--n': options.length } as CSSProperties}>
        {options.map((o, k) => (
          <Fragment key={o.name}>
            {k > 0 && <li className="decision-or" aria-hidden="true"><span>or</span></li>}
            <li className={`decision-opt${o.chosen ? ' is-chosen' : ''}`}>
              <span className="decision-tag">
                {o.chosen ? (
                  <>
                    <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 4.8 9 10 3" /></svg>
                    Chosen
                  </>
                ) : (
                  <>Option {String.fromCharCode(65 + k)}<span className="sr-only">, not chosen</span></>
                )}
              </span>
              <h4>{o.name}</h4>
              <p>{o.note}</p>
            </li>
          </Fragment>
        ))}
      </ul>
      <div className="decision-why">
        <span className="decision-why-k">Because</span>
        <div className="decision-why-v">{because}</div>
      </div>
    </div>
  );
}

/** Generalised insight cards: a small ember label, a short title, one line of detail. */
export function Insights({ items }: { items: { label: string; title: string; detail: string }[] }) {
  return (
    <ul className="insights">
      {items.map((it) => (
        <li key={it.label} className="insight">
          <span className="insight-k">{it.label}</span>
          <h3>{it.title}</h3>
          <p>{it.detail}</p>
        </li>
      ))}
    </ul>
  );
}

/** Each claim with a mono tag that says what kind of evidence backs it. */
export function Evidence({ items }: { items: { claim: ReactNode; kind: string }[] }) {
  return (
    <ul className="evidence">
      {items.map((it, k) => (
        <li key={k}>
          <span className="evidence-kind"><span className="sr-only">Evidence type: </span>{it.kind}</span>
          <p className="evidence-claim">{it.claim}</p>
        </li>
      ))}
    </ul>
  );
}

export function Block({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <section id={`section-${n}`} className="cs-block rv" aria-labelledby={`b-${n}`} data-beat={title} data-n={n}>
      <h2 id={`b-${n}`}>
        <span className="n" aria-hidden="true">{n}</span>
        {title}
      </h2>
      <div>{children}</div>
    </section>
  );
}

export function Reflection({ children }: { children: ReactNode }) {
  return (
    <section className="cs-reflect rv" aria-labelledby="reflect-h" data-beat="Reflection">
      <h2 id="reflect-h" className="mono-label">Reflection</h2>
      <p>{children}</p>
    </section>
  );
}

export function NextCase({ slug }: { slug: CaseStudy['slug'] }) {
  const i = caseStudies.findIndex((c) => c.slug === slug);
  const next = caseStudies[(i + 1) % caseStudies.length];
  const { thumb } = next;
  return (
    <nav className="cs-next" aria-label="Next case study" data-beat="Next case study">
      <Link to={`/work/${next.slug}`} className="cs-next-link" data-cursor="Next">
        <span className="cs-next-body">
          <span className="mono-label">Next case study</span>
          <span className="t">{next.title} <span aria-hidden="true">&rarr;</span></span>
        </span>
        <span className="cs-next-thumb">
          <img
            src={`${import.meta.env.BASE_URL}images/${thumb.src}`}
            alt={thumb.alt}
            loading="lazy"
            decoding="async"
            style={thumb.pos ? { objectPosition: thumb.pos } : undefined}
          />
        </span>
      </Link>
      <Link to={{ pathname: '/', hash: '#contact' }} className="cs-back">Get in touch</Link>
    </nav>
  );
}
