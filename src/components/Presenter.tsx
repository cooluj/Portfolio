import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { prefersReducedMotion } from './useReveal';

/*
 * Presenter mode for case studies. One store, read by the header's Present button and by <Presenter />
 * (mounted once in Layout). It writes html[data-present] on /work/* routes, steps through the stops
 * with the keyboard, and shows a quiet progress line. It stays on in this tab while moving between case studies.
 */

const KEY = 'ua-present';
// .cs-block keeps case studies that are not yet on beats steppable
const STOPS = '.cs-head, .glance, .beat, .cs-block, .cs-reflect, .cs-next';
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

/** Room left above a block that a step brings to the top of the screen. */
const TOP_ROOM = 32;
/** Content should end this far above the bar, clear of the fade that sits on top of it. */
const BOTTOM_ROOM = 24;
/** How far a stop's last block may run into the fade before it earns a press of its own (card padding, a caption's descenders). */
const SLACK = 12;

/** The blocks a stop is read by: a beat's head and each child of its body; an older .cs-block's heading and each child of its content. */
const PARTS = ':scope:not(.cs-block) > :not(.beat-body), :scope > .beat-body > *, :scope.cs-block > h2, :scope.cs-block > div > *';

type Part = { el: HTMLElement; top: number; bottom: number };
type Stop = { top: number; parts: Part[]; cTop: number; cBot: number };

/** Each stop's position and the blocks inside it, in page coordinates. Content edges ignore the stop's own padding. */
function measureStops(list: HTMLElement[]): Stop[] {
  return list.map((el) => {
    // a stop still rising in (.rv) is drawn shifted; measure where it will settle
    const t = getComputedStyle(el).transform;
    const shift = t && t !== 'none' ? new DOMMatrixReadOnly(t).m42 : 0;
    const at = scrollY - shift;
    const top = el.getBoundingClientRect().top + at;
    const parts = [...el.querySelectorAll<HTMLElement>(PARTS)]
      .map((c) => ({ el: c, r: c.getBoundingClientRect() }))
      .filter(({ r }) => r.height > 0)
      .map(({ el: c, r }) => ({ el: c, top: r.top + at, bottom: r.bottom + at }))
      .sort((x, y) => x.top - y.top);
    const cTop = parts.length ? Math.min(...parts.map((p) => p.top)) : top;
    const cBot = parts.length ? Math.max(...parts.map((p) => p.bottom)) : top;
    return { top, parts, cTop, cBot };
  });
}

const WAIT = 'data-pr-wait';
const releaseAll = () => document.querySelectorAll(`[${WAIT}]`).forEach((el) => el.removeAttribute(WAIT));

/**
 * A block that a step would leave cut by the bar is held back (faded out) until the next press brings it up,
 * so every screen shows whole ideas only. A block that starts at the top of the screen is never held: it is being read.
 */
function holdCut(y: number) {
  const bar = y + innerHeight - barHeight();
  const line = bar - BOTTOM_ROOM;
  measureStops(stops()).forEach((s) =>
    s.parts.forEach((p) => {
      const cut = p.top > y + TOP_ROOM + 40 && p.top < bar && p.bottom > line + SLACK;
      p.el.toggleAttribute(WAIT, cut);
    }),
  );
}

export default function Presenter() {
  const { pathname } = useLocation();
  const isCase = pathname.startsWith('/work/');
  const on = usePresenting();
  const active = on && isCase;

  // i and total count every stop (they drive the track); n and beats are the beat number and count the slides show
  const [pos, setPos] = useState({ i: 0, total: 0, n: '', beats: 0, kicker: '', title: '' });
  const [said, setSaid] = useState('');
  const target = useRef<number | null>(null);
  /** Where the last step put the page; scrolling away from it by hand shows every held block again. */
  const landed = useRef<number | null>(null);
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
  const entering = useRef(false);
  useEffect(() => {
    if (was.current === active) return;
    was.current = active;
    if (!isCase) return;
    // on entry the first stop is announced together with how to move (see below)
    if (active) entering.current = true;
    else setSaid('Presenter mode off.');
  }, [active, isCase]);

  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    html.setAttribute('data-present', '');
    // switched on from the keyboard: hand focus to Next, so Space keeps advancing instead of pressing Present again
    if (document.activeElement?.classList.contains('cs-present')) document.querySelector<HTMLElement>('.pr-next')?.focus({ preventScroll: true });
    // once the larger presenter type has laid out, hold back whatever the first screen would cut
    const first = window.setTimeout(() => {
      holdCut(scrollY);
      landed.current = scrollY;
    }, 150);
    return () => {
      clearTimeout(first);
      html.removeAttribute('data-present');
      releaseAll();
    };
  }, [active]);

  const go = useCallback((y: number) => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const top = Math.max(0, Math.min(Math.round(y), max));
    holdCut(top);
    landed.current = top;
    target.current = top;
    clearTimeout(settle.current);
    // the step is over when the scroll ends ('scrollend' below), or after this, whichever comes first
    settle.current = window.setTimeout(() => (target.current = null), 1500);
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
  }, []);

  /**
   * Step forward or back. A stop whose content fits is shown whole in one press; a taller one is read block by block,
   * each press bringing the first block that did not fit to the top. Padding never costs a press.
   */
  const step = useCallback(
    (dir: 1 | -1 | 'first' | 'last') => {
      const list = stops();
      if (!list.length) return;
      if (dir === 'first') return go(0);
      const all = measureStops(list);
      // the usable height: down to the fade above the bar
      const view = innerHeight - barHeight() - BOTTOM_ROOM;
      /** Where a stop starts: its top, or lower if that is what it takes to show all of its content at once. */
      const entry = (k: number) => {
        if (k === 0) return 0;
        const s = all[k];
        const fits = s.cBot - s.cTop <= view - TOP_ROOM;
        return fits ? Math.max(s.top, s.cBot - view) : Math.max(s.top, s.cTop - TOP_ROOM - 16);
      };
      if (dir === 'last') return go(entry(all.length - 1));
      const base = target.current ?? scrollY;
      // the stop being shown: the last one whose top is at or above the top of the screen (above the first counts as in it)
      let i = 0;
      all.forEach((s, k) => {
        if (s.top <= base + 2) i = k;
      });
      const s = all[i];
      if (dir === 1) {
        const line = base + view;
        // a remainder smaller than the slack is not worth a press of its own
        if (s.cBot > line + SLACK) {
          // the first block that is not fully on screen comes to the top
          const cut = s.parts.find((p) => p.bottom > line + SLACK);
          let y = cut ? cut.top - TOP_ROOM : base + view * 0.85;
          // a tiny move is not a step: the block is taller than the screen, so read on by most of a screen instead
          if (y < base + view * 0.25) y = base + view * 0.85;
          // never run past the end of this stop's content: the last screen ends on its last block
          y = Math.min(y, s.cBot - view);
          return go(y);
        }
        if (i + 1 < all.length) go(entry(i + 1));
        return;
      }
      const start = entry(i);
      if (base > start + 4) {
        // back within the stop, to the block that starts the previous screen
        const room = base - view + TOP_ROOM;
        const tops = s.parts.map((p) => p.top - TOP_ROOM).filter((t) => t < base - 40 && t >= room);
        const y = tops.length ? Math.min(...tops) : base - view * 0.85;
        return go(Math.max(y, start));
      }
      if (i > 0) go(entry(i - 1));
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
          n: el?.dataset.n ?? '',
          beats: list.filter((s) => s.dataset.n).length,
          kicker: el?.dataset.beat ?? el?.querySelector('h2')?.textContent?.replace(/^\d+/, '').trim() ?? '',
          title: head?.dataset.presentTitle ?? '',
        };
        const same = (Object.keys(next) as (keyof typeof next)[]).every((k) => p[k] === next[k]);
        return same ? p : next;
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
      // read by hand (wheel, scrollbar, find in page): nothing stays held back
      if (target.current === null && landed.current !== null && Math.abs(scrollY - landed.current) > 8) {
        landed.current = null;
        releaseAll();
      }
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
      landed.current = null;
      releaseAll();
    };
  }, [active, pathname]);

  // Announce the current stop once scrolling settles.
  useEffect(() => {
    if (!active || !pos.total) return;
    const t = window.setTimeout(() => {
      const where = pos.n ? `${pos.kicker}, ${Number(pos.n) || pos.n} of ${pos.beats}` : pos.kicker;
      setSaid(entering.current ? `Presenter mode on. Arrow keys, Space and Page Down move through the story; Escape exits. ${where}` : where);
      entering.current = false;
    }, 450);
    return () => clearTimeout(t);
  }, [active, pos.i, pos.total, pos.n, pos.beats, pos.kicker]);

  useEffect(() => {
    if (!active) return;
    const done = () => {
      if (target.current === null) return;
      clearTimeout(settle.current);
      target.current = null;
    };
    // a held block that takes keyboard focus is shown at once
    const reveal = (e: FocusEvent) => (e.target as HTMLElement | null)?.closest?.(`[${WAIT}]`)?.removeAttribute(WAIT);
    addEventListener('scrollend', done);
    addEventListener('focusin', reveal);
    return () => {
      removeEventListener('scrollend', done);
      removeEventListener('focusin', reveal);
    };
  }, [active]);

  useEffect(() => () => clearTimeout(settle.current), []);

  const exit = () => {
    setPresenting(false);
    document.querySelector<HTMLElement>('.cs-present')?.focus({ preventScroll: true });
  };

  const total = Math.max(pos.total, 1);
  return (
    <>
      <div className="pr-live sr-only" role="status" aria-live="polite">{said}</div>
      {active && (
        <div className="pr-bar" role="region" aria-label="Presenter controls">
          <p className="pr-where">
            <span className="pr-title">{pos.title}</span>
            <span className="pr-sep" aria-hidden="true">·</span>
            {pos.n && (
              <>
                <span className="pr-count">
                  {pos.n} <span className="pr-of">/ {pad(pos.beats)}</span>
                </span>
                <span className="pr-sep" aria-hidden="true">·</span>
              </>
            )}
            <span className="pr-kicker">{pos.kicker}</span>
          </p>
          <div className="pr-ctl">
            <button type="button" className="pr-btn" onClick={() => step(-1)} aria-label="Previous">
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" /></svg>
            </button>
            <button type="button" className="pr-btn pr-next" onClick={() => step(1)} aria-label="Next">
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
