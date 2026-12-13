import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { prefersReducedMotion } from './useReveal';

/*
 * Presenter mode for case studies. One store, read by the header's Present button and by <Presenter />
 * (mounted once in Layout). It writes html[data-present] on /work/* routes, steps through the stops
 * with the keyboard, and shows a quiet progress line. It stays on in this tab while moving between case studies.
 */

const KEY = 'ua-present';
const STOPS = '.cs-head, .glance, .beat, .cs-reflect, .cs-next';
const DIALOGS = '#menu.open, .lab-panel.open, .ft-pal-scrim, .ft-help';

const read = () => {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

let presenting = read();
const subs = new Set<() => void>();

export function setPresenting(on: boolean) {
  presenting = on;
  try {
    if (on) sessionStorage.setItem(KEY, '1');
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage can be blocked; the mode still works for this page */
  }
  subs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

/** True while presenter mode is switched on (it only takes effect on case study routes). */
export function usePresenting() {
  return useSyncExternalStore(subscribe, () => presenting, () => false);
}

const isField = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
};
/** Space on these presses them, so it is left alone. */
const isPressable = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el?.closest?.('button, a[href], summary, [role="button"], [role="checkbox"], [role="switch"], [role="tab"]');
};
const dialogOpen = () => !!document.querySelector(DIALOGS);
const stops = () => [...document.querySelectorAll<HTMLElement>(STOPS)];
const pad = (n: number) => String(n).padStart(2, '0');
const barHeight = () => document.querySelector<HTMLElement>('.pr-bar')?.offsetHeight ?? 0;

/** The stop that owns the reading line, 40% of the way down the screen. */
function currentIndex(list: HTMLElement[]) {
  const line = innerHeight * 0.4;
  let i = 0;
  list.forEach((el, k) => {
    if (el.getBoundingClientRect().top <= line) i = k;
  });
  return i;
}

export default function Presenter() {
  const { pathname } = useLocation();
  const isCase = pathname.startsWith('/work/');
  const on = usePresenting();
  const active = on && isCase;

  const [pos, setPos] = useState({ i: 0, total: 0, kicker: '', title: '' });
  const [said, setSaid] = useState('');
  const target = useRef<number | null>(null);
  const settle = useRef(0);

  // Shift+P toggles on any case study, unless the visitor is typing or a dialog is open.
  useEffect(() => {
    if (!isCase) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'P' || !e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isField(e.target) || dialogOpen()) return;
      e.preventDefault();
      setPresenting(!presenting);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [isCase]);

  // Announce entering and leaving (only when the switch itself changes on a case study).
  const was = useRef(active);
  useEffect(() => {
    if (was.current === active) return;
    was.current = active;
    if (!isCase) return;
    setSaid(
      active
        ? 'Presenter mode on. Arrow keys, Space and Page Down move through the story. Escape exits.'
        : 'Presenter mode off.',
    );
  }, [active, isCase]);

  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    html.setAttribute('data-present', '');
    return () => html.removeAttribute('data-present');
  }, [active]);

  const go = useCallback((y: number) => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const top = Math.max(0, Math.min(Math.round(y), max));
    target.current = top;
    clearTimeout(settle.current);
    settle.current = window.setTimeout(() => (target.current = null), 900);
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }, []);

  /** Step forward or back. A stop taller than the screen is read in screenfuls before moving on. */
  const step = useCallback(
    (dir: 1 | -1 | 'first' | 'last') => {
      const list = stops();
      if (!list.length) return;
      const base = target.current ?? scrollY;
      const tops = list.map((el) => el.getBoundingClientRect().top + scrollY);
      const bottoms = list.map((el) => el.getBoundingClientRect().bottom + scrollY);
      if (dir === 'first') return go(0);
      if (dir === 'last') return go(tops[tops.length - 1]);
      // above the first stop counts as being in it
      let i = 0;
      tops.forEach((t, k) => {
        if (t <= base + 2) i = k;
      });
      const view = innerHeight - barHeight();
      const chunk = Math.max(200, view * 0.8);
      if (dir === 1) {
        const next = tops[i + 1];
        if (bottoms[i] > base + view + 4) return go(next !== undefined ? Math.min(base + chunk, next) : base + chunk);
        if (next !== undefined) go(next);
        return;
      }
      if (tops[i] < base - 2) return go(Math.max(base - chunk, i === 0 ? 0 : tops[i]));
      if (i > 0) go(i - 1 === 0 ? 0 : tops[i - 1]);
    },
    [go],
  );

  // Keys while presenting.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (dialogOpen() || isField(e.target)) return;
      switch (e.key) {
        case 'ArrowDown':
        case 'ArrowRight':
        case 'PageDown':
          e.preventDefault();
          step(1);
          break;
        case 'ArrowUp':
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault();
          step(-1);
          break;
        case ' ':
          if (isPressable(e.target)) return;
          e.preventDefault();
          step(e.shiftKey ? -1 : 1);
          break;
        case 'Home':
          e.preventDefault();
          step('first');
          break;
        case 'End':
          e.preventDefault();
          step('last');
          break;
        case 'Escape':
          e.preventDefault();
          setPresenting(false);
          document.querySelector<HTMLElement>('.cs-present')?.focus({ preventScroll: true });
          break;
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [active, step]);

  // Track the current stop for the progress line.
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const list = stops();
      const i = currentIndex(list);
      const el = list[i];
      const head = document.querySelector<HTMLElement>('.cs-head');
      setPos((p) => {
        const next = {
          i,
          total: list.length,
          kicker: el?.dataset.beat ?? '',
          title: head?.dataset.presentTitle ?? '',
        };
        return p.i === next.i && p.total === next.total && p.kicker === next.kicker && p.title === next.title ? p : next;
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    schedule();
    // the page renders its stops after this effect on a route change; measure again once it has
    const late = window.setTimeout(schedule, 120);
    return () => {
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      clearTimeout(late);
    };
  }, [active, pathname]);

  // Announce the current stop once scrolling settles.
  useEffect(() => {
    if (!active || !pos.total) return;
    const t = window.setTimeout(() => setSaid(`${pos.i + 1} of ${pos.total}: ${pos.kicker}`), 450);
    return () => clearTimeout(t);
  }, [active, pos.i, pos.total, pos.kicker]);

  useEffect(() => () => clearTimeout(settle.current), []);

  const exit = () => {
    setPresenting(false);
    document.querySelector<HTMLElement>('.cs-present')?.focus({ preventScroll: true });
  };

  const total = Math.max(pos.total, 1);
  return (
    <>
      <div className="sr-only" role="status" aria-live="polite">{said}</div>
      {active && (
        <div className="pr-bar" role="region" aria-label="Presenter controls">
          <p className="pr-where">
            <span className="pr-title">{pos.title}</span>
            <span className="pr-sep" aria-hidden="true">·</span>
            <span className="pr-count">
              {pad(pos.i + 1)} <span className="pr-of">/ {pad(total)}</span>
            </span>
            <span className="pr-sep" aria-hidden="true">·</span>
            <span className="pr-kicker">{pos.kicker}</span>
          </p>
          <div className="pr-ctl">
            <button type="button" className="pr-btn" onClick={() => step(-1)} aria-label="Previous">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" /></svg>
            </button>
            <button type="button" className="pr-btn" onClick={() => step(1)} aria-label="Next">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
            </button>
            <button type="button" className="pr-exit" onClick={exit}>
              Exit <kbd aria-hidden="true">Esc</kbd>
            </button>
          </div>
          <span className="pr-track" aria-hidden="true">
            <i style={{ transform: `scaleX(${(pos.i + 1) / total})` }} />
          </span>
        </div>
      )}
    </>
  );
}
