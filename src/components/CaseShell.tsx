import {
  Children,
  Fragment,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { caseStudies, type CaseStudy } from '../data/work';
import { loops, type Film } from '../data/films';
import CountUp from './CountUp';
import FilmPlayer from './FilmPlayer';
import type { SourceTag } from './Figure';
import { prefersReducedMotion, useReveal } from './useReveal';
import { setPresenting, usePresenting } from './Presenter';

/*
 * The case-study system (DESIGN.md). A page is a sequence of stops:
 *   <CaseHeader> (cover) -> <AtAGlance> -> <Beat> holding 1 to 3 <Scene>s -> <Reflection> -> <NextCase>.
 * Every scene is one presenter stop. Type tiers, grid spans and media frames live in src/styles/caseshell.css.
 */

const pad = (n: number | string) => (typeof n === 'number' ? String(n).padStart(2, '0') : n);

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

type HeaderProps = {
  slug: CaseStudy['slug'];
  /** The cover promise, up to 12 words (T9). */
  lede: ReactNode;
  /** A ruled fact list: up to four rows, a mono label over a value. */
  meta: { k: string; v: ReactNode }[];
  /** The cover medium on its stage: a <FilmPlayer loop>, or a <Figure>. */
  children?: ReactNode;
  /** A portrait medium (4:5) takes columns 8 to 12 instead of 5 to 12. */
  portrait?: boolean;
};

/** The cover: back link and Present, the identity bar and count, the title in one line, the lede and facts beside the product. */
export function CaseHeader({ slug, lede, meta, children, portrait }: HeaderProps) {
  useReveal();
  const ref = useRef<HTMLElement>(null);
  const i = caseStudies.findIndex((c) => c.slug === slug);
  const c = caseStudies[i];
  const [still] = useState(() => prefersReducedMotion());
  const num = String(i + 1).padStart(2, '0');
  const total = String(caseStudies.length).padStart(2, '0');
  // the article carries the study's tint; pages that have not set it yet get it here
  useEffect(() => {
    const art = ref.current?.closest('article.cs');
    if (art && !art.getAttribute('data-case')) art.setAttribute('data-case', slug);
  }, [slug]);
  const cls = ['cs-head', still ? 'is-still' : '', children ? 'has-cover' : '', portrait ? 'is-portrait' : ''].filter(Boolean).join(' ');
  return (
    <header ref={ref} className={cls} data-beat="Cover" data-present-title={c.title}>
      <div className="cs-topline">
        <Link to={{ pathname: '/', hash: '#work' }} className="cs-back">
          <span aria-hidden="true">&larr;</span> All work
        </Link>
        <PresentButton />
      </div>
      <p className="cs-count">
        <span className="cs-idbar" aria-hidden="true" />
        Case study {num} / {total}
      </p>
      <h1 className={`cs-title${c.title.length > 14 ? ' is-long' : ''}`}>
        <span className="cs-title-in">{c.title}</span>
      </h1>
      <p className="cs-lede">{lede}</p>
      <dl className="cs-facts">
        {meta.map((m) => (
          <div key={m.k}>
            <dt>{m.k}</dt>
            <dd>{m.v}</dd>
          </div>
        ))}
      </dl>
      {children && <div className="cs-cover-media">{children}</div>}
    </header>
  );
}

export type StripItem = {
  /** A real number; it counts up once. Strings show as written (for example "≈30"). */
  value: number | string;
  prefix?: string;
  suffix?: string;
  /** The T7 unit under the figure. */
  unit: string;
  /** The single highlighted figure (ember). */
  mark?: boolean;
};

/** Two to four T8 figures with T7 units, split by 1px rules. Final values under reduced motion and in presenter mode. */
export function FigureStrip({ items, note }: { items: StripItem[]; note?: ReactNode }) {
  const presenting = usePresenting();
  return (
    <div className="strip-wrap">
      <ul className="strip" style={{ '--n': items.length } as CSSProperties}>
        {items.map((it) => (
          <li key={it.unit} className={it.mark ? 'is-mark' : undefined}>
            <span className="strip-v">
              {it.prefix && <span className="strip-fix">{it.prefix}</span>}
              {typeof it.value === 'number' && !presenting ? <CountUp value={it.value} duration={700} /> : typeof it.value === 'number' ? it.value.toLocaleString('en-US') : it.value}
              {it.suffix && <span className="strip-fix">{it.suffix}</span>}
            </span>
            <span className="strip-u">{it.unit}</span>
          </li>
        ))}
      </ul>
      {note && <p className="strip-note">{note}</p>}
    </div>
  );
}

/** An evidence tag pill: Measured, Observed in testing, Founder-reported, Self-reported, Prototype content, Illustrative. */
export function Tag({ kind }: { kind: string }) {
  const slug = kind.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  return (
    <span className="ev-tag" data-kind={slug}>
      <span className="sr-only">Evidence type: </span>
      {kind}
    </span>
  );
}

type GlanceItem = { k: string; v: ReactNode; tag?: string | string[] };

/** At a glance: optional figure strip, then four ruled rows (Problem, My role, What I did, Result). One stop. */
export function AtAGlance({ items, figures, note }: { items: GlanceItem[]; figures?: StripItem[]; note?: ReactNode }) {
  const h = useId();
  return (
    <section className="glance rv" aria-labelledby={h} data-beat="At a glance">
      <h2 id={h} className="glance-h">At a glance</h2>
      {figures && <FigureStrip items={figures} note={note} />}
      <dl className="glance-rows">
        {items.map((it) => (
          <div key={it.k}>
            <dt>{it.k}</dt>
            <dd>{it.v}</dd>
            {it.tag && (
              <dd className="glance-tag">
                {(Array.isArray(it.tag) ? it.tag : [it.tag]).map((t) => <Tag key={t} kind={t} />)}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </section>
  );
}

type BeatCtx = { num: string; kicker: string; sid: string };
const BeatContext = createContext<BeatCtx | null>(null);

export type SceneLayout = 'statement' | 'split' | 'exhibit' | 'component' | 'walk';

type SceneProps = {
  /**
   * statement: kicker in the rail, headline, lead, optional figure in `wide`.
   * split: headline and lead in columns 1 to 5, one exhibit in 6 to 12.
   * exhibit: one-line headline, then the exhibit `full`.
   * component: a Decision, table or pair in `wide` (or `full`).
   * walk: a <Walkthrough>; in presenter mode the steps sit under the headline beside the stage.
   */
  layout?: SceneLayout;
  /** T1 headline, read aloud as written (12 words or fewer). */
  title?: ReactNode;
  /** T4 lead, 40 words or fewer. A second paragraph marked data-present-hide shows only in scroll mode. */
  lead?: ReactNode;
  /** The exhibit span: `wide` (columns 3 to 12) or `full` (1 to 12). Split scenes always use `exhibit`. */
  span?: 'wide' | 'full';
  children?: ReactNode;
  className?: string;
  /** Set by <Beat>: the first scene's headline is the beat's h2. */
  index?: number;
};

/** One scene: exactly one presenter stop, one idea, one medium. */
export function Scene({ layout = 'statement', title, lead, span, children, className, index = 0 }: SceneProps) {
  const ctx = useContext(BeatContext);
  const num = ctx?.num ?? '';
  const kicker = ctx?.kicker ?? '';
  const H = index === 0 ? 'h2' : 'h3';
  const hid = index === 0 && ctx ? `${ctx.sid}-h` : undefined;
  const sp = layout === 'split' ? 'exhibit' : span ?? (layout === 'exhibit' || layout === 'walk' ? 'full' : 'wide');
  return (
    <div className={`scene sc-${layout} rv${className ? ` ${className}` : ''}`} data-beat={kicker || undefined} data-n={num || undefined}>
      <div className="sc-text">
        {kicker && (
          <p className="sc-kicker" aria-hidden="true">
            {num && <span className="sc-n">{num}</span>}
            {num && <span className="sc-dot">·</span>}
            <span>{kicker}</span>
          </p>
        )}
        {title ? (
          <H id={hid} className="sc-title">
            {kicker && <span className="sr-only">{num ? `${num}, ` : ''}{kicker}: </span>}
            {title}
          </H>
        ) : (
          kicker && <H id={hid} className="sr-only">{num ? `${num}, ` : ''}{kicker}</H>
        )}
        {lead && <div className="sc-lead lead">{typeof lead === 'string' ? <p>{lead}</p> : lead}</div>}
      </div>
      {children && <div className={`sc-x sp-${sp}`}>{children}</div>}
    </div>
  );
}

type BeatProps = {
  n: number | string;
  kicker: string;
  /** A beat with a title is one statement scene; without one, its children are <Scene>s. */
  title?: ReactNode;
  lead?: ReactNode;
  layout?: SceneLayout;
  span?: 'wide' | 'full';
  children?: ReactNode;
  id?: string;
};

/** A chapter (`03 · The call`) holding 1 to 3 scenes. No rule between beats: whitespace and the ember number separate them. */
export function Beat({ n, kicker, title, lead, layout, span, children, id }: BeatProps) {
  const num = n === '' ? '' : pad(n);
  const sid = id ?? `beat-${num || kicker.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  let k = 0;
  const body =
    title !== undefined || lead !== undefined ? (
      <Scene layout={layout} title={title} lead={lead} span={span}>
        {children}
      </Scene>
    ) : (
      Children.map(children, (c) => (isValidElement(c) && c.type === Scene ? cloneElement(c as ReactElement<SceneProps>, { index: k++ }) : c))
    );
  return (
    <BeatContext.Provider value={{ num, kicker, sid }}>
      <section id={sid} className="beat" aria-labelledby={`${sid}-h`}>
        {body}
      </section>
    </BeatContext.Provider>
  );
}

/**
 * "The tour": the full film as its own beat right after At a glance, headed "The 62-second tour" (from the film's duration).
 * One stop; it never autoplays, and ArrowDown moves on and pauses it.
 */
export function Tour({ film, tag = 'FILM', caption }: { film: Film; tag?: SourceTag; caption?: ReactNode }) {
  const secs = Math.round(film.duration);
  return (
    <section id="tour" className="beat beat-tour" aria-labelledby="tour-h">
      <div className="scene sc-tour rv" data-beat="The tour">
        <div className="sc-text">
          <p className="sc-kicker" aria-hidden="true">
            <span>The tour</span>
          </p>
          <h2 id="tour-h" className="sc-title sc-title-t2">
            The {secs}-second tour
          </h2>
        </div>
        <div className="sc-x sp-full">
          <FilmPlayer film={film} tag={tag} caption={caption} />
        </div>
      </div>
    </section>
  );
}

/** The short body of a scene. Pass a string for one paragraph, or <p> elements. */
export function Lead({ children }: { children: ReactNode }) {
  return <div className="lead">{typeof children === 'string' ? <p>{children}</p> : children}</div>;
}

/** A quiet one-line caveat (T6). Prefer a caption tag on the medium it qualifies. */
export function Note({ children }: { children: ReactNode }) {
  return <p className="beat-note">{children}</p>;
}

/**
 * In-place builds: in presenter mode ArrowDown swaps the exhibit and the headline stays put (at most 3).
 * In scroll mode the builds stack.
 */
export function Builds({ children }: { children: ReactNode }) {
  return (
    <div className="builds" data-swap="">
      {Children.toArray(children).map((c, i) => (
        <div key={i} className="build" data-build="">
          {c}
        </div>
      ))}
    </div>
  );
}

type DecisionOption = { name: string; note: string; chosen?: boolean; thumb?: { src: string; alt: string } };

/** The call: a T2 question, the options as ruled columns (the chosen one ruled in ember), then "Because" in T10. */
export function Decision({ question, options, because, note }: { question: ReactNode; options: DecisionOption[]; because: ReactNode; note?: ReactNode }) {
  const h = useId();
  return (
    <div className="decision" role="group" aria-labelledby={h}>
      <h3 id={h} className="decision-q">{question}</h3>
      <ul className="decision-opts" style={{ '--n': options.length } as CSSProperties}>
        {options.map((o, k) => (
          <Fragment key={o.name}>
            {k > 0 && <li className="decision-or" aria-hidden="true"><span>or</span></li>}
            <li className={`decision-opt${o.chosen ? ' is-chosen' : ''}`}>
              {o.thumb && <img className="decision-thumb" src={o.thumb.src} alt={o.thumb.alt} loading="lazy" decoding="async" />}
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
      {note && <p className="decision-note">{note}</p>}
    </div>
  );
}

/** Three ruled columns: a T7 label, a T3 title, one T5 line. No cards. */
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
export const Columns = Insights;

const LEGEND: Record<string, string> = {
  measured: 'Solid: measured',
  'observed-in-testing': 'Outline: observed in testing',
  'founder-reported': 'Dashed: founder-reported',
  'self-reported': 'Dashed: self-reported',
  'prototype-content': 'Dotted: prototype content',
  illustrative: 'Dotted: illustrative',
};

/** Evidence table: one T4 claim per row, its evidence tag in the rail. `legend` prints the one-line key (first use on a page). */
export function Evidence({ items, legend }: { items: { claim: ReactNode; kind: string }[]; legend?: boolean }) {
  const kinds = [...new Set(items.map((it) => it.kind.toLowerCase().replace(/[^a-z]+/g, '-')))];
  return (
    <div className="evidence-wrap">
      {legend && <p className="evidence-legend" aria-hidden="true">{kinds.map((k) => LEGEND[k]).filter(Boolean).join(' · ')}</p>}
      <ul className="evidence">
        {items.map((it, k) => (
          <li key={k}>
            <Tag kind={it.kind} />
            <p className="evidence-claim">{it.claim}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A ruled table of label and value rows (at most 4), opened by a strong rule and a T7 title. */
export function Rows({ title, rows }: { title?: string; rows: { k: string; v: ReactNode; d?: ReactNode }[] }) {
  return (
    <div className="rows">
      {title && <p className="rows-h">{title}</p>}
      <dl>
        {rows.map((r) => (
          <div key={r.k}>
            <dt>{r.k}</dt>
            <dd>
              {r.v}
              {r.d && <span className="rows-d">{r.d}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** A comparison pair: two halves at equal height; the favored side gets a 1px --fg top rule. */
export function Pair({ children, favor, label }: { children: ReactNode; favor?: 0 | 1; label?: string }) {
  return (
    <div className="pair" role={label ? 'group' : undefined} aria-label={label}>
      {Children.toArray(children).map((c, i) => (
        <div key={i} className={`pair-half${favor === i ? ' is-favored' : ''}`}>
          {c}
        </div>
      ))}
    </div>
  );
}

/** Legacy layout for studies not yet on scenes. The presenter reads it block by block. */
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

/** One sentence (30 words or fewer) in T10. */
export function Reflection({ children }: { children: ReactNode }) {
  return (
    <section className="cs-reflect rv" aria-labelledby="reflect-h" data-beat="Reflection">
      <h2 id="reflect-h" className="cs-reflect-k">Reflection</h2>
      <p>{children}</p>
    </section>
  );
}

/** The next study: its tint as a 3px rule, its title at T1, its loop poster (or cover) in color. */
export function NextCase({ slug }: { slug: CaseStudy['slug'] }) {
  const i = caseStudies.findIndex((c) => c.slug === slug);
  const next = caseStudies[(i + 1) % caseStudies.length];
  const loop = loops[next.slug];
  const thumb = loop
    ? { src: `${import.meta.env.BASE_URL}${loop.poster}`, alt: '', pos: undefined }
    : { src: `${import.meta.env.BASE_URL}images/${next.thumb.src}`, alt: '', pos: next.thumb.pos };
  return (
    <nav className="cs-next" aria-label="Next case study" data-beat="Next case study" data-case={next.slug}>
      <Link to={`/work/${next.slug}`} className="cs-next-link" data-cursor="Next">
        <span className="cs-next-body">
          <span className="cs-next-k">Next case study</span>
          <span className="t">
            <span className="cs-next-title">{next.title}</span> <span aria-hidden="true">&rarr;</span>
          </span>
          <span className="cs-next-cat">{next.cat}</span>
        </span>
        <span className="cs-next-thumb">
          <img src={thumb.src} alt={thumb.alt} loading="lazy" decoding="async" style={thumb.pos ? { objectPosition: thumb.pos } : undefined} />
        </span>
      </Link>
      <Link to={{ pathname: '/', hash: '#contact' }} className="cs-back cs-contact">Get in touch</Link>
    </nav>
  );
}
