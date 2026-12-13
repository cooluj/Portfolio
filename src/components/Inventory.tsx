import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { aboutItems, type AboutItem } from '../data/about';
import { photos as homePhotos } from '../data/home';
import { prefersReducedMotion } from './useReveal';
import '../styles/about.css';

const BASE = import.meta.env.BASE_URL;
const img = (name: string) => `${BASE}images/${name}`;
const variant = (name: string, w: number) => img(name.replace(/\.webp$/, `-${w}.webp`));
const altFor = (src: string) => homePhotos.find((p) => p.src === src)?.alt ?? '';

const COLS = 4;
const TOTAL = aboutItems.length;
const EMAIL = 'ujjawal-agrawal@outlook.com';
const pad = (n: number) => String(n).padStart(2, '0');

/** Line glyphs on a 24 grid: stroke 1.5, round caps and joins, no fill. Generic shapes, no game or brand assets. */
const GLYPHS: Record<string, ReactNode> = {
  golf: (
    <>
      <circle cx="12" cy="9" r="6" />
      <circle cx="10" cy="7.5" r="0.4" />
      <circle cx="13.6" cy="8" r="0.4" />
      <circle cx="11.4" cy="10.8" r="0.4" />
      <path d="M9.5 15.5h5L13 17.5V21h-2v-3.5z" />
    </>
  ),
  climbing: (
    <>
      <path d="M5 14.5c-1.2-3.2 1-7.4 5.2-8.4 3.1-.8 6.2 0 8 1.9 2 2.1 1.6 5.2-.4 7.2-2.1 2.1-5.2 3-8.2 2.6C7.3 17.4 5.6 16.2 5 14.5z" />
      <circle cx="12.5" cy="11" r="1.5" />
    </>
  ),
  gym: (
    <>
      <path d="M7.5 12h9" />
      <rect x="5" y="7" width="2.5" height="10" rx="1" />
      <rect x="2.5" y="9" width="2.5" height="6" rx="0.8" />
      <rect x="16.5" y="7" width="2.5" height="10" rx="1" />
      <rect x="19" y="9" width="2.5" height="6" rx="0.8" />
    </>
  ),
  anime: (
    <>
      <circle cx="16.5" cy="7.5" r="3" />
      <path d="M14.4 9.6 4 20M17.6 10.3 12 15.9M13.7 6.4 9 11.1" />
    </>
  ),
  music: (
    <>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3" y="14" width="4" height="6.5" rx="1.5" />
      <rect x="17" y="14" width="4" height="6.5" rx="1.5" />
    </>
  ),
  lalaland: (
    <>
      <path d="M8 21V6.5c0-2.2 1.6-3.5 4-3.5s4 1.3 4 3.5" />
      <path d="M6 21h4" />
      <path d="M14 10.5h4l-1-3.5h-2z" />
    </>
  ),
  cologne: (
    <>
      <rect x="9" y="3" width="6" height="3.5" rx="1" />
      <path d="M10.5 6.5v3M13.5 6.5v3" />
      <rect x="5.5" y="9.5" width="13" height="11.5" rx="2" />
      <path d="M9 15.25h6" />
    </>
  ),
  minecraft: (
    <>
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </>
  ),
  zelda: <path d="M3 13V7h2V5h5v2h4V5h5v2h2v6h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2z" strokeLinejoin="miter" />,
  seattle: (
    <>
      <ellipse cx="12" cy="8" rx="6.5" ry="1.75" />
      <path d="M12 6.25V2" />
      <path d="M10 9.8l1 5.2-2 6M14 9.8l-1 5.2 2 6M8 21h8" />
    </>
  ),
  travel: (
    <>
      <path d="M4 20.5h16" />
      <path d="M6 20.5V15h12v5.5" />
      <path d="M6 15a6 6 0 0 1 12 0" />
      <path d="M12 9V5M10.5 5h3" />
    </>
  ),
  tunnel: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <rect x="10" y="10" width="4" height="4" rx="1" />
    </>
  ),
};

function Glyph({ id }: { id: string }) {
  return (
    <svg className="inv-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {GLYPHS[id]}
    </svg>
  );
}

function Photos({ item, thumb }: { item: AboutItem; thumb?: boolean }) {
  if (!item.photos) return null;
  const n = item.photos.length;
  return (
    <ul className={`inv-photos inv-photos-${n}`} aria-label={`${item.title} photos`}>
      {item.photos.map((p) => (
        <li key={p.src}>
          <figure>
            <img
              src={variant(p.src, 640)}
              srcSet={`${variant(p.src, 320)} 320w, ${variant(p.src, 640)} 640w`}
              sizes={thumb ? '8rem' : n > 1 ? '(min-width: 960px) 15rem, 33vw' : '(min-width: 960px) 22rem, 100vw'}
              alt={altFor(p.src)}
              loading="lazy"
              decoding="async"
              style={p.pos ? { objectPosition: p.pos } : undefined}
            />
            <figcaption>{p.cap}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

function Chips({ chips, lit }: { chips: string[]; lit?: string | null }) {
  return (
    <ul className="inv-chips">
      {chips.map((c) => (
        <li key={c} className={c === lit ? 'is-lit' : undefined}>{c}</li>
      ))}
    </ul>
  );
}

/** The tunnel clip. The video exists only while this slot is shown, never autoplays, and pauses on unmount. */
function Clip({ clip, onRide }: { clip: NonNullable<AboutItem['clip']>; onRide: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (playing) v.play().catch(() => setPlaying(false));
    else v.pause();
  }, [playing]);

  useEffect(() => {
    const v = video.current;
    return () => v?.pause();
  }, []);

  return (
    <div className="inv-clip">
      <video
        ref={video}
        src={`${BASE}${clip.src}`}
        poster={`${BASE}${clip.poster}`}
        muted
        loop
        playsInline
        preload="none"
        aria-label={clip.label}
      />
      <div className="inv-clip-row">
        <button type="button" className="ctl" aria-pressed={playing} onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause clip' : 'Play clip'}
        </button>
        <a href="#main" className="inv-ride" onClick={(e) => { e.preventDefault(); onRide(); }}>
          Ride the tunnel again <span aria-hidden="true">↑</span>
        </a>
      </div>
    </div>
  );
}

export default function Inventory() {
  const [selected, setSelected] = useState(0);
  const [seen, setSeen] = useState<Set<string>>(() => new Set([aboutItems[0].id]));
  const [listView, setListView] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [artist, setArtist] = useState<string | null>(null);
  const slots = useRef<(HTMLButtonElement | null)[]>([]);
  const focusNext = useRef<number | null>(null);

  // Focus a slot once it is on screen again (after arrows, "See golf" or leaving the list view).
  useEffect(() => {
    if (focusNext.current === null || listView) return;
    slots.current[focusNext.current]?.focus();
    focusNext.current = null;
  });

  const select = (i: number, focus = false) => {
    const item = aboutItems[i];
    const next = new Set(seen);
    next.add(item.id);
    setSeen(next);
    setSelected(i);
    if (focus) focusNext.current = i;
    const done = next.size === TOTAL && seen.size < TOTAL ? ' All twelve found.' : '';
    setAnnounce(`${item.label}, ${item.tag.toLowerCase()}. ${next.size} of ${TOTAL} found.${done}`);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const row = Math.floor(selected / COLS);
    let to = selected;
    switch (e.key) {
      case 'ArrowRight': to = Math.min(selected + 1, row * COLS + COLS - 1, TOTAL - 1); break;
      case 'ArrowLeft': to = Math.max(selected - 1, row * COLS); break;
      case 'ArrowDown': to = selected + COLS < TOTAL ? selected + COLS : selected; break;
      case 'ArrowUp': to = selected - COLS >= 0 ? selected - COLS : selected; break;
      case 'Home': to = 0; break;
      case 'End': to = TOTAL - 1; break;
      default: return;
    }
    e.preventDefault();
    if (to !== selected) select(to, true);
  };

  const jumpTo = (id: string) => {
    const i = aboutItems.findIndex((it) => it.id === id);
    if (i < 0) return;
    setListView(false);
    select(i, true);
  };

  const toggleList = () => {
    if (listView) {
      setListView(false);
      focusNext.current = selected;
    } else {
      setSeen(new Set(aboutItems.map((it) => it.id)));
      setListView(true);
    }
  };

  const pickArtist = (chips: string[]) => {
    const pool = chips.filter((c) => c !== artist);
    setArtist(pool[Math.floor(Math.random() * pool.length)]);
  };

  const ride = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  };

  const allFound = seen.size === TOTAL;
  const item = aboutItems[selected];

  const note = (it: AboutItem) => (
    <p className="inv-note">
      {it.note}
      {it.jump && (
        <>
          {' '}
          <button type="button" className="inv-jump" onClick={() => jumpTo(it.jump!.to)}>{it.jump.label}</button>
          {it.jump.after}
        </>
      )}
    </p>
  );

  return (
    <div className="inv">
      <div className="inv-head">
        <div className="inv-head-text">
          <h2 id="inv-h">Off the clock</h2>
          <p>Twelve things the resume leaves out. Click one, or use the arrow keys.</p>
        </div>
        <div className="inv-status">
          <p className="inv-count">
            {listView ? (
              'Skipped to the end. Fair.'
            ) : allFound ? (
              <>All twelve found. You now know more about me than my resume does. Say hi: <a href={`mailto:${EMAIL}`} data-cursor="Mail">{EMAIL}</a></>
            ) : (
              `Found ${seen.size} of ${TOTAL}`
            )}
          </p>
          <button type="button" className="ctl inv-toggle" aria-pressed={listView} onClick={toggleList}>
            {listView ? 'Back to the grid' : 'Show all twelve'}
          </button>
        </div>
      </div>

      <span className="sr-only" aria-live="polite">{announce}</span>

      {listView ? (
        <ol className="inv-list">
          {aboutItems.map((it, i) => (
            <li key={it.id}>
              <span className="inv-list-glyph"><Glyph id={it.id} /></span>
              <div className="inv-list-body">
                <p className="inv-kicker">{pad(i + 1)} / {TOTAL} · {it.tag}</p>
                <h4>{it.title}</h4>
                {note(it)}
                {it.chips && <Chips chips={it.chips} />}
                <Photos item={it} thumb />
                {it.clip && (
                  <img className="inv-list-poster" src={`${BASE}${it.clip.poster}`} alt={it.clip.label} loading="lazy" decoding="async" />
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="inv-body">
          <div className="inv-grid" role="radiogroup" aria-labelledby="inv-h" onKeyDown={onKeyDown}>
            {aboutItems.map((it, i) => {
              const on = i === selected;
              return (
                <button
                  key={it.id}
                  ref={(el) => { slots.current[i] = el; }}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  className={`inv-slot${seen.has(it.id) && !on ? ' is-seen' : ''}`}
                  data-cursor="Pick"
                  onClick={() => { if (!on) select(i); }}
                >
                  <Glyph id={it.id} />
                  <span className="inv-label">{it.label}</span>
                  <span className="inv-dot" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="inv-pane">
            <div className="inv-pane-in" key={item.id}>
              <p className="inv-kicker">{pad(selected + 1)} / {TOTAL} · {item.tag}</p>
              <h4>{item.title}</h4>
              {note(item)}
              {item.chips && <Chips chips={item.chips} lit={item.picker ? artist : null} />}
              {item.picker && item.chips && (
                <div className="inv-pick">
                  <button type="button" className="ctl" onClick={() => pickArtist(item.chips!)}>Pick one for me</button>
                  <span className="inv-pick-line" aria-live="polite">{artist ? `Put on ${artist}.` : ''}</span>
                </div>
              )}
              <Photos item={item} />
              {item.clip && <Clip clip={item.clip} onRide={ride} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
