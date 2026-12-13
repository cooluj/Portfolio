import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Still } from '../data/films';
import { Caption, FullPage, type SourceTag } from './Figure';
import { useBuild } from './Presenter';
import { prefersReducedMotion } from './useReveal';

export type WalkStep = {
  still: Still;
  /** Defaults to the still's own label. */
  title?: string;
  /** One sentence (25 words or fewer) that restates what the still shows. */
  body: ReactNode;
};

type Props = {
  steps: WalkStep[];
  tag?: SourceTag;
  caption?: ReactNode;
  /** Names the list for assistive tech, e.g. "The officer journey". */
  label?: string;
};

const src = (p: string) => `${import.meta.env.BASE_URL}${p}`;
/** Stills taller than 16:10 are shown through a window that pans down the page. */
const isTall = (s: Still) => s.h / s.w > 0.7;
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * A sticky stage that changes as each step's text scrolls into view (DESIGN.md section 6).
 * At 1100px and up: steps in columns 1 to 4, the stage in columns 5 to 12, crossfading with a slight push.
 * Below 1100px: each step shows its still inline, then its text. In presenter mode each step is a build.
 */
export default function Walkthrough({ steps, tag, caption, label }: Props) {
  const list = useRef<HTMLOListElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pan, setPan] = useState(0);
  const built = useBuild(list);
  const shown = built ?? active;

  // Scroll mode: the step crossing the middle of the screen is the active one.
  useEffect(() => {
    if (built !== null) return;
    const ol = list.current;
    if (!ol || !('IntersectionObserver' in window)) return;
    const items = [...ol.querySelectorAll<HTMLElement>(':scope > li')];
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(items.indexOf(e.target as HTMLElement));
        }),
      { rootMargin: '-45% 0px -45% 0px' },
    );
    items.forEach((it) => io.observe(it));
    return () => io.disconnect();
  }, [built]);

  // Tall stills pan from the top of the page to the bottom as their step passes (not under reduced motion).
  const tall = isTall(steps[shown].still);
  useEffect(() => {
    if (built !== null || !tall || prefersReducedMotion()) {
      setPan(0);
      return;
    }
    const li = list.current?.children[shown] as HTMLElement | undefined;
    if (!li) return;
    let frame = 0;
    const run = () => {
      frame = 0;
      const r = li.getBoundingClientRect();
      const p = (innerHeight * 0.55 - r.top) / Math.max(1, r.height);
      setPan(Math.max(0, Math.min(1, p)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    addEventListener('scroll', schedule, { passive: true });
    schedule();
    return () => {
      removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
    };
  }, [shown, tall, built]);

  // Keep the stage centred on the screen whatever its height.
  useEffect(() => {
    const el = side.current;
    if (!el || !('ResizeObserver' in window)) return;
    const ro = new ResizeObserver(() => el.style.setProperty('--wt-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cap = (tag || caption) && <Caption as="p" tag={tag}>{caption}</Caption>;
  return (
    <div className="wt" style={{ '--n': steps.length } as CSSProperties}>
      <ol ref={list} className="wt-steps builds" aria-label={label}>
        {steps.map((s, i) => (
          <li
            key={s.still.src}
            className={`wt-step${i === shown ? ' is-on' : ''}`}
            data-build=""
            tabIndex={0}
            aria-current={i === shown ? 'step' : undefined}
            onFocus={() => built === null && setActive(i)}
          >
            <figure className="wt-inline fig fig-capture">
              <div className={`fig-media${isTall(s.still) ? ' is-window' : ''}`}>
                <img src={src(s.still.src)} alt={s.still.alt} width={s.still.w} height={s.still.h} loading="lazy" decoding="async" />
              </div>
            </figure>
            <div className="wt-text">
              <p className="wt-count" aria-hidden="true">
                {pad(i + 1)} / {pad(steps.length)}
              </p>
              <h3 className="wt-title">{s.title ?? s.still.label}</h3>
              <p className="wt-body">{s.body}</p>
              {isTall(s.still) && <FullPage src={src(s.still.src)} alt={s.still.alt} />}
            </div>
          </li>
        ))}
      </ol>
      <div ref={side} className="wt-side">
        <div className="wt-stage fig-media" aria-hidden="true">
          {steps.map((s, i) => (
            <img
              key={s.still.src}
              className={`${i === shown ? 'is-on' : ''}${i < shown ? ' is-past' : ''}`}
              src={src(s.still.src)}
              alt=""
              width={s.still.w}
              height={s.still.h}
              loading={i < 2 ? 'eager' : 'lazy'}
              decoding="async"
              style={isTall(s.still) ? ({ objectPosition: `50% ${i === shown ? pan * 100 : 0}%` } as CSSProperties) : undefined}
            />
          ))}
        </div>
        {cap && <div className="wt-cap wt-cap-side">{cap}</div>}
      </div>
      {cap && <div className="wt-cap wt-cap-inline">{cap}</div>}
    </div>
  );
}
