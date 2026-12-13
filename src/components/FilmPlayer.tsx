import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Film } from '../data/films';
import { Caption, type SourceTag } from './Figure';
import { prefersReducedMotion } from './useReveal';

type Props = {
  /** An entry from `films` or `loops` in src/data/films.ts. */
  film: Film;
  /** A short muted loop: the living cover. Without it, the full film with poster, chapters and controls. */
  loop?: boolean;
  /** Loops only: autoplay when allowed (default true). Never under reduced motion or Save-Data. */
  autoplayLoop?: boolean;
  /** Caption source tag; the caption sentence defaults to the film's own caption. */
  tag?: SourceTag;
  caption?: ReactNode;
  /** Names the film for its controls, e.g. "the tour". */
  name?: string;
  /** Sit on the flat `--case-stage` (default true). */
  stage?: boolean;
};

const base = import.meta.env.BASE_URL;
const url = (p: string) => `${base}${p}`;

/** 61.8 -> "1:02" */
export const clock = (s: number) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/** The phone-sized source below 900px, chosen once when the player mounts. */
function useSource(film: Film) {
  return useMemo(() => {
    const small = typeof window !== 'undefined' && window.matchMedia('(max-width: 899px)').matches;
    return url(small ? film.srcMobile : film.src);
  }, [film]);
}

/** Only one video plays on screen: starting one pauses the rest. */
function pauseOthers(self: HTMLVideoElement) {
  document.querySelectorAll('video').forEach((v) => {
    if (v !== self && !v.paused) v.pause();
  });
}

function PlayIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L13 8z" /></svg>;
}
function PauseIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 3h2.5v10H4.5zM9 3h2.5v10H9z" /></svg>;
}

/* ---------------------------------------------------------------- loop ---------------------------------------------------------------- */

const LOOP_KEY = (slug: string) => `ua-loop-paused:${slug}`;

function LoopPlayer({ film, autoplayLoop = true, tag, caption, stage = true }: Props) {
  const v = useRef<HTMLVideoElement>(null);
  const src = useSource(film);
  const [playing, setPlaying] = useState(false);
  // 'auto' follows the view; 'paused' and 'playing' are the visitor's own choice and stick
  const [want, setWant] = useState<'auto' | 'paused' | 'playing'>(() => {
    try {
      return sessionStorage.getItem(LOOP_KEY(film.slug)) === '1' ? 'paused' : 'auto';
    } catch {
      return 'auto';
    }
  });
  const allowed = useMemo(() => {
    if (!autoplayLoop || typeof window === 'undefined' || prefersReducedMotion()) return false;
    const c = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return !c?.saveData;
  }, [autoplayLoop]);
  const inView = useRef(false);
  const wantRef = useRef(want);
  wantRef.current = want;

  const sync = useCallback(() => {
    const el = v.current;
    if (!el) return;
    const w = wantRef.current;
    const go = inView.current && !document.hidden && (w === 'playing' || (w === 'auto' && allowed));
    if (go && el.paused) {
      pauseOthers(el);
      el.play().catch(() => setPlaying(false));
    } else if (!go && !el.paused) el.pause();
  }, [allowed]);

  useEffect(() => {
    const el = v.current;
    if (!el) return;
    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => (inView.current = e.isIntersecting && e.intersectionRatio >= 0.25));
          sync();
        },
        { threshold: [0, 0.25, 0.5] },
      );
      io.observe(el);
    } else {
      inView.current = true;
      sync();
    }
    const onVis = () => sync();
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    document.addEventListener('visibilitychange', onVis);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.pause();
    };
  }, [sync]);

  useEffect(() => {
    sync();
  }, [want, sync]);

  const toggle = () => {
    const next = playing ? 'paused' : 'playing';
    try {
      if (next === 'paused') sessionStorage.setItem(LOOP_KEY(film.slug), '1');
      else sessionStorage.removeItem(LOOP_KEY(film.slug));
    } catch {
      /* the choice still holds for this visit */
    }
    if (next === 'playing') inView.current = true;
    setWant(next);
  };

  const body = (
    <figure className="fig fig-film film-loop">
      <div className="fig-media" style={{ aspectRatio: `${film.width} / ${film.height}` }}>
        <video
          ref={v}
          src={src}
          poster={url(film.poster)}
          width={film.width}
          height={film.height}
          muted
          playsInline
          loop
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
        />
        <button type="button" className="loop-ctl" onClick={toggle}>
          {playing ? <PauseIcon /> : <PlayIcon />}
          <span>{playing ? 'Pause' : 'Play'}</span>
          <span className="sr-only"> the looping preview</span>
        </button>
      </div>
      <Caption tag={tag}>{caption ?? film.caption}</Caption>
    </figure>
  );
  return stage ? <div className="stage">{body}</div> : body;
}

/* ---------------------------------------------------------------- film ---------------------------------------------------------------- */

type Seg = { label: string; start: number; end: number };

function FullFilm({ film, tag = 'FILM', caption, name = 'the tour', stage = true }: Props) {
  const v = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const src = useSource(film);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [t, setT] = useState(0);
  const pending = useRef<number | null>(null);
  const dur = film.duration;

  const segs: Seg[] = useMemo(
    () =>
      film.chapters.map((c, i) => ({
        label: c.label,
        start: i === 0 ? 0 : c.t,
        end: i + 1 < film.chapters.length ? film.chapters[i + 1].t : dur,
      })),
    [film, dur],
  );
  const at = Math.max(0, segs.findIndex((s) => t >= s.start && t < s.end));
  const activeSeg = ended ? segs.length - 1 : at;

  // Follow the clock smoothly while playing; one listener set per element, all removed on unmount.
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      setT(el.currentTime);
      raf = requestAnimationFrame(tick);
    };
    const onPlay = () => {
      setPlaying(true);
      setEnded(false);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(raf);
      setT(el.currentTime);
    };
    const onEnd = () => {
      setEnded(true);
      setPlaying(false);
      cancelAnimationFrame(raf);
      setT(dur);
    };
    const onMeta = () => {
      if (pending.current !== null) {
        el.currentTime = pending.current;
        pending.current = null;
      }
    };
    const onSeeked = () => setT(el.currentTime);
    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('ended', onEnd);
    el.addEventListener('loadedmetadata', onMeta);
    el.addEventListener('seeked', onSeeked);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('ended', onEnd);
      el.removeEventListener('loadedmetadata', onMeta);
      el.removeEventListener('seeked', onSeeked);
      el.pause();
    };
  }, [dur]);

  const play = useCallback(() => {
    const el = v.current;
    if (!el) return;
    if (ended) {
      el.currentTime = 0;
      setEnded(false);
    }
    setStarted(true);
    pauseOthers(el);
    el.play().catch(() => setPlaying(false));
  }, [ended]);

  const toggle = useCallback(() => {
    const el = v.current;
    if (!el) return;
    if (el.paused) play();
    else el.pause();
  }, [play]);

  const seek = useCallback(
    (to: number, andPlay = false) => {
      const el = v.current;
      if (!el) return;
      const x = Math.max(0, Math.min(dur - 0.05, to));
      setEnded(false);
      setT(x);
      if (el.readyState >= 1) el.currentTime = x;
      else {
        pending.current = x;
        el.load();
      }
      if (andPlay) play();
      else setStarted(true);
    },
    [dur, play],
  );

  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const now = v.current?.currentTime ?? t;
    if (e.key === 'ArrowRight') seek(now + 5);
    else if (e.key === 'ArrowLeft') seek(now - 5);
    else if (e.key === 'Home') seek(0);
    else if (e.key === 'End') seek(dur);
    else return;
    e.preventDefault();
  };

  const onFrameKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      toggle();
    }
  };

  const fullscreen = () => {
    const box = frame.current;
    const el = v.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (!box || !el) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (box.requestFullscreen) box.requestFullscreen().catch(() => el.webkitEnterFullscreen?.());
    else el.webkitEnterFullscreen?.();
  };

  const over = !started || ended;
  const total = clock(dur);
  const body = (
    <figure className={`fig fig-film film${playing ? ' is-playing' : ''}${over ? ' is-over' : ''}`}>
      <div
        ref={frame}
        className="fig-media film-frame"
        style={{ aspectRatio: `${film.width} / ${film.height}` }}
        tabIndex={started && !ended ? 0 : -1}
        role="group"
        aria-label={`Film: ${name}. Space or Enter plays and pauses.`}
        onKeyDown={onFrameKey}
        onClick={(e) => {
          if (started && !ended && e.target === v.current) toggle();
        }}
      >
        <video
          ref={v}
          data-film=""
          src={src}
          poster={url(film.poster)}
          width={film.width}
          height={film.height}
          muted
          playsInline
          preload="none"
          tabIndex={-1}
          disablePictureInPicture
        />
        {over && (
          <button type="button" className="film-play" onClick={play}>
            <span className="film-disc" aria-hidden="true">
              {ended ? (
                <svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 1-6.6 4.7M5 4v5h5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
              ) : (
                <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>
              )}
            </span>
            <span className="film-label">{ended ? 'Replay' : `Play ${name}, ${total}`}</span>
          </button>
        )}
      </div>
      <div className="film-bar">
        <button type="button" className="film-btn" onClick={toggle} aria-label={playing ? `Pause ${name}` : `Play ${name}`}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <div className="film-rail" role="group" aria-label={`Chapters of ${name}. Left and Right seek 5 seconds.`} onKeyDown={onRailKey}>
          {segs.map((s, i) => {
            const fill = ended ? 1 : Math.max(0, Math.min(1, (t - s.start) / (s.end - s.start)));
            const on = i === activeSeg && started;
            return (
              <button
                key={s.label}
                type="button"
                className={`film-seg${on ? ' is-on' : ''}`}
                style={{ flexGrow: s.end - s.start }}
                aria-current={on ? 'true' : undefined}
                onClick={() => seek(film.chapters[i].t, true)}
              >
                <span className="film-track" aria-hidden="true"><i style={{ transform: `scaleX(${fill})` }} /></span>
                <span className="film-ch">
                  <span className="film-ch-t">{clock(film.chapters[i].t)}</span> {s.label}
                </span>
              </button>
            );
          })}
        </div>
        <span className="film-time" aria-hidden="true">
          {clock(t)} / {total}
        </span>
        <button type="button" className="film-btn" onClick={fullscreen} aria-label={`Show ${name} full screen`}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" /></svg>
        </button>
      </div>
      <Caption tag={tag}>
        {caption ?? film.caption} No sound.
      </Caption>
    </figure>
  );
  return stage ? <div className="stage">{body}</div> : body;
}

/**
 * Real product footage from src/data/films.ts (DESIGN.md section 6).
 * `loop`: a muted, autoplaying living cover with a visible Pause control; poster only under reduced motion.
 * Otherwise: the full film with a poster, a play disc, a chapter rail that seeks, time and full screen. Never autoplays.
 */
export default function FilmPlayer(props: Props) {
  return props.loop ? <LoopPlayer {...props} /> : <FullFilm {...props} />;
}
