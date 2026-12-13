import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { prefersReducedMotion } from './useReveal';

/*
 * Presenter mode for case studies. One store, read by the header's Present button and by <Presenter />
 * (mounted once in Layout). It writes html[data-present] on /work/* routes, steps through the stops
 * with the keyboard, and shows a quiet progress line. It stays on in this tab while moving between case studies.
 *
 * Stops (DESIGN.md section 4): every scene is one stop and fits one screen by construction. A stop may hold one
 * `.builds` element; its `[data-build]` children are stepped in place (the headline does not move) before the
 * presenter moves on. Each build change sets `data-on` on the active child and dispatches `pr-build` (detail: index,
 * or -1 when presenting ends) on the `.builds` element, which `useBuild` turns into React state.
 */

const KEY = 'ua-present';
/** `.cs-block` keeps case studies that are not yet on scenes steppable (read block by block, as before). */
const STOPS = '.cs-head, .glance, .scene, .cs-block, .cs-reflect, .cs-next';
const DIALOGS = '#menu.open, .lab-panel.open, .ft-pal-scrim, .ft-help, dialog[open]';
const GLIDE_MS = 520;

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

/**
 * The presenter's build index for a `.builds` element, or null when not presenting.
 * Components use it to show the active build (a walkthrough step, a bar's still).
 */
export function useBuild(ref: RefObject<HTMLElement>) {
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = (e: Event) => {
      const d = (e as CustomEvent<number>).detail;
      setAt(typeof d === 'number' && d >= 0 ? d : null);
    };
    el.addEventListener('pr-build', on);
    return () => el.removeEventListener('pr-build', on);
  }, [ref]);
  return at;
}

const isField = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
};
/** Space on these presses them, so it is left alone. */
const isPressable = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el?.closest?.('button, a[href], summary, video, [role="button"], [role="checkbox"], [role="switch"], [role="tab"]');
};
const dialogOpen = () => !!document.querySelector(DIALOGS);
const stops = () => [...document.querySelectorAll<HTMLElement>(STOPS)];
const pad = (n: number) => String(n).padStart(2, '0');
const barHeight = () => document.querySelector<HTMLElement>('.pr-bar')?.offsetHeight ?? 0;

type Builds = { el: HTMLElement; items: HTMLElement[]; at: number };
function buildsOf(stop: HTMLElement | undefined): Builds | null {
  const el = stop?.querySelector<HTMLElement>('.builds');
  if (!el) return null;
  const items = [...el.querySelectorAll<HTMLElement>(':scope > [data-build]')];
  if (items.length < 2) return null;
  const at = Math.min(items.length - 1, Math.max(0, Number(el.dataset.buildAt ?? 0) || 0));
  return { el, items, at };
}
function setBuild(b: Builds, i: number) {
  b.items.forEach((it, k) => it.toggleAttribute('data-on', k === i));
  b.el.dataset.buildAt = String(i);
  b.el.dispatchEvent(new CustomEvent('pr-build', { detail: i }));
}
function resetBuilds(on: boolean) {
  document.querySelectorAll<HTMLElement>('.builds').forEach((el) => {
    const items = [...el.querySelectorAll<HTMLElement>(':scope > [data-build]')];
    if (on && items.length > 1) setBuild({ el, items, at: 0 }, 0);
    else {
      items.forEach((it) => it.removeAttribute('data-on'));
      delete el.dataset.buildAt;
      el.dispatchEvent(new CustomEvent('pr-build', { detail: -1 }));
    }
  });
}
/** Moving on stops the film: ArrowDown and PageDown advance and pause it. */
const pauseFilms = () => document.querySelectorAll<HTMLVideoElement>('video[data-film]').forEach((v) => v.pause());

/** The stop that owns the reading line, 40% of the way down the screen. */
function currentIndex(list: HTMLElement[]) {
  const line = innerHeight * 0.4;
  let i = 0;
  list.forEach((el, k) => {
    if (el.getBoundingClientRect().top <= line) i = k;
  });
  return i;
}

/** Room left above a block that a legacy step brings to the top of the screen. */
const TOP_ROOM = 32;
const BOTTOM_ROOM = 24;
const SLACK = 12;
/** The blocks a legacy `.cs-block` stop is read by: its heading and each child of its content. */
const PARTS = ':scope > h2, :scope > div > *';

type Stop = { top: number; legacy: boolean; parts: { top: number; bottom: number }[]; cTop: number; cBot: number };

function measureStops(list: HTMLElement[]): Stop[] {
  return list.map((el) => {
    // a stop still rising in (.rv) is drawn shifted; measure where it will settle
    const t = getComputedStyle(el).transform;
    const shift = t && t !== 'none' ? new DOMMatrixReadOnly(t).m42 : 0;
    const at = scrollY - shift;
    const top = el.getBoundingClientRect().top + at;
    const legacy = el.classList.contains('cs-block');
    const parts = legacy
      ? [...el.querySelectorAll<HTMLElement>(PARTS)]
          .map((c) => c.getBoundingClientRect())
          .filter((r) => r.height > 0)
          .map((r) => ({ top: r.top + at, bottom: r.bottom + at }))
          .sort((x, y) => x.top - y.top)
      : [];
    const r = el.getBoundingClientRect();
    const cTop = parts.length ? Math.min(...parts.map((p) => p.top)) : top;
    const cBot = parts.length ? Math.max(...parts.map((p) => p.bottom)) : r.bottom + at;
    return { top, legacy, parts, cTop, cBot };
  });
}

/** Ease out, close to the --expo curve. */
const expo = (p: number) => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));

export default function Presenter() {
  const { pathname } = useLocation();
  const isCase = pathname.startsWith('/work/');
  const on = usePresenting();
  const active = on && isCase;

  const [pos, setPos] = useState({ i: 0, total: 0, n: '', beats: 0, kicker: '', title: '', build: '' });
  const [tint, setTint] = useState('');
  const [said, setSaid] = useState('');
  const target = useRef<number | null>(null);
  const glide = useRef(0);

  const measure = useRef<() => void>(() => {});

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

  // In development, name anything that sits between stops: the presenter would skip it.
  useEffect(() => {
    if (!import.meta.env.DEV || !isCase) return;
    const t = window.setTimeout(() => {
      const art = document.querySelector('article.cs');
      if (!art) return;
      [...art.children].forEach((c) => {
        if (c.matches('.cs-head, .glance, .scene, .cs-reflect, .cs-next')) return;
        if (c.matches('.beat') && c.children.length && [...c.children].every((k) => k.matches('.scene'))) return;
        console.warn('[presenter] Not a stop; move it into a scene:', c);
      });
    }, 400);
    return () => clearTimeout(t);
  }, [isCase, pathname]);

  // Announce entering and leaving (only when the switch itself changes on a case study).
  const was = useRef(active);
  const entering = useRef(false);
  useEffect(() => {
    if (was.current === active) return;
    was.current = active;
    if (!isCase) return;
    if (active) entering.current = true;
    else setSaid('Presenter mode off.');
  }, [active, isCase]);

  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    html.setAttribute('data-present', '');
    // switched on from the keyboard: hand focus to Next, so Space keeps advancing instead of pressing Present again
    if (document.activeElement?.classList.contains('cs-present')) document.querySelector<HTMLElement>('.pr-next')?.focus({ preventScroll: true });
    const first = window.setTimeout(() => {
      resetBuilds(true);
      measure.current();
    }, 60);
    return () => {
      clearTimeout(first);
      html.removeAttribute('data-present');
      resetBuilds(false);
    };
  }, [active, pathname]);

  const stopGlide = useCallback(() => {
    cancelAnimationFrame(glide.current);
    glide.current = 0;
    target.current = null;
  }, []);

  const go = useCallback(
    (y: number) => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const top = Math.max(0, Math.min(Math.round(y), max));
      cancelAnimationFrame(glide.current);
      target.current = top;
      const from = scrollY;
      if (prefersReducedMotion() || Math.abs(top - from) < 2) {
        window.scrollTo({ top, behavior: 'instant' });
        target.current = null;
        measure.current();
        return;
      }
      let t0 = 0;
      const tick = (now: number) => {
        if (!t0) t0 = now;
        const p = Math.min(1, (now - t0) / GLIDE_MS);
        window.scrollTo({ top: from + (top - from) * expo(p), behavior: 'instant' });
        if (p < 1) glide.current = requestAnimationFrame(tick);
        else {
          glide.current = 0;
          target.current = null;
          measure.current();
        }
      };
      glide.current = requestAnimationFrame(tick);
    },
    [],
  );

  /**
   * Step forward or back. Builds inside the current stop come first; then the next stop is brought to the top.
   * A legacy `.cs-block` taller than the screen is still read block by block.
   */
  const step = useCallback(
    (dir: 1 | -1 | 'first' | 'last') => {
      pauseFilms();
      const list = stops();
      if (!list.length) return;
      if (dir === 'first') return go(0);
      const all = measureStops(list);
      const view = innerHeight - barHeight() - BOTTOM_ROOM;
      const entry = (k: number) => {
        if (k === 0) return 0;
        const s = all[k];
        if (!s.legacy) return s.top;
        const fits = s.cBot - s.cTop <= view - TOP_ROOM;
        return fits ? Math.max(s.top, s.cBot - view) : Math.max(s.top, s.cTop - TOP_ROOM - 16);
      };
      const arrive = (k: number, back: boolean) => {
        const b = buildsOf(list[k]);
        if (b) setBuild(b, back ? b.items.length - 1 : 0);
        go(entry(k));
      };
      if (dir === 'last') return arrive(all.length - 1, false);
      const base = target.current ?? scrollY;
      let i = 0;
      all.forEach((s, k) => {
        if (s.top <= base + innerHeight * 0.25) i = k;
      });
      const s = all[i];
      const b = buildsOf(list[i]);
      if (dir === 1) {
        if (b && b.at < b.items.length - 1) {
          setBuild(b, b.at + 1);
          measure.current();
          return;
        }
        if (s.legacy) {
          const line = base + view;
          if (s.cBot > line + SLACK) {
            const cut = s.parts.find((p) => p.bottom > line + SLACK);
            let y = cut ? cut.top - TOP_ROOM : base + view * 0.85;
            if (y < base + view * 0.25) y = base + view * 0.85;
            y = Math.min(y, s.cBot - view);
            return go(y);
          }
        }
        if (i + 1 < all.length) arrive(i + 1, false);
        return;
      }
      if (b && b.at > 0) {
        setBuild(b, b.at - 1);
        measure.current();
        return;
      }
      const start = entry(i);
      if (s.legacy && base > start + 4) {
        const room = base - view + TOP_ROOM;
        const tops = s.parts.map((p) => p.top - TOP_ROOM).filter((t) => t < base - 40 && t >= room);
        const y = tops.length ? Math.min(...tops) : base - view * 0.85;
        return go(Math.max(y, start));
      }
      if (base > start + 4) return go(start);
      if (i > 0) arrive(i - 1, true);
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
        case 'PageDown':
          e.preventDefault();
          step(1);
          break;
        case 'ArrowRight':
          // inside the film's chapter rail, Right seeks
          if ((e.target as HTMLElement | null)?.closest?.('.film-rail')) return;
          e.preventDefault();
          step(1);
          break;
        case 'ArrowUp':
        case 'PageUp':
          e.preventDefault();
          step(-1);
          break;
        case 'ArrowLeft':
          if ((e.target as HTMLElement | null)?.closest?.('.film-rail')) return;
          e.preventDefault();
          step(-1);
          break;
        case ' ':
          if (isPressable(e.target) || (e.target as HTMLElement | null)?.closest?.('.film')) return;
          e.preventDefault();
          step(e.shiftKey ? -1 : 1);
          break;
        case 'Home':
          if ((e.target as HTMLElement | null)?.closest?.('.film-rail')) return;
          e.preventDefault();
          step('first');
          break;
        case 'End':
          if ((e.target as HTMLElement | null)?.closest?.('.film-rail')) return;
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
    // a hand on the wheel or the screen takes over from a glide in progress
    const takeOver = () => {
      if (glide.current) stopGlide();
    };
    addEventListener('keydown', onKey);
    addEventListener('wheel', takeOver, { passive: true });
    addEventListener('touchstart', takeOver, { passive: true });
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('wheel', takeOver);
      removeEventListener('touchstart', takeOver);
      stopGlide();
    };
  }, [active, step, stopGlide]);

  // Track the current stop for the progress line.
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const run = () => {
      frame = 0;
      const list = stops();
      const i = currentIndex(list);
      const el = list[i];
      const head = document.querySelector<HTMLElement>('.cs-head');
      const b = buildsOf(el);
      const beats = new Set(list.map((s) => s.dataset.n).filter(Boolean)).size;
      setPos((p) => {
        const next = {
          i,
          total: list.length,
          n: el?.dataset.n ?? '',
          beats,
          kicker: el?.dataset.beat ?? el?.querySelector('h2')?.textContent?.replace(/^\d+/, '').trim() ?? '',
          title: head?.dataset.presentTitle ?? '',
          build: b ? `${b.at + 1}/${b.items.length}` : '',
        };
        const same = (Object.keys(next) as (keyof typeof next)[]).every((k) => p[k] === next[k]);
        return same ? p : next;
      });
      const art = document.querySelector('article.cs');
      if (art) setTint(getComputedStyle(art).getPropertyValue('--case').trim());
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(run);
    };
    measure.current = schedule;
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    schedule();
    const late = window.setTimeout(schedule, 120);
    return () => {
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      clearTimeout(late);
      measure.current = () => {};
    };
  }, [active, pathname]);

  // Announce the current stop once scrolling settles.
  useEffect(() => {
    if (!active || !pos.total) return;
    const t = window.setTimeout(() => {
      const where = (pos.n ? `${pos.kicker}, ${Number(pos.n) || pos.n} of ${pos.beats}` : pos.kicker) + (pos.build ? `, step ${pos.build.replace('/', ' of ')}` : '');
      setSaid(entering.current ? `Presenter mode on. Arrow keys, Space and Page Down move through the story; Escape exits. ${where}` : where);
      entering.current = false;
    }, 450);
    return () => clearTimeout(t);
  }, [active, pos.i, pos.total, pos.n, pos.beats, pos.kicker, pos.build]);

  useEffect(() => () => cancelAnimationFrame(glide.current), []);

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
            {tint && <span className="pr-dot" aria-hidden="true" style={{ background: tint }} />}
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
            {pos.build && (
              <>
                <span className="pr-sep" aria-hidden="true">·</span>
                <span className="pr-build">{pos.build}</span>
              </>
            )}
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
