import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { aboutItems, aboutTeaser, type AboutItem } from '../data/about';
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
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** The About intro's links open a slot here; the event carries the slot id and, for Music, an artist to light. */
const OPEN = 'inv:open';
type OpenDetail = { id?: string; chip?: string };

/**
 * Line glyphs on a 24 grid: round caps and joins, no fill. Generic shapes, no game or brand assets.
 * Shapes with className "f" also fill in, softly, once the large drawing in the pane has finished.
 */
const GLYPHS: Record<string, ReactNode> = {
  golf: (
    <>
      <path d="M10 20.5V3" />
      <path className="f" d="M10 3.5l8 3-8 3z" />
      <ellipse cx="10" cy="20.5" rx="6.5" ry="1.5" />
      <circle cx="17.5" cy="16.5" r="1.5" />
    </>
  ),
  climbing: (
    <>
      <path d="M2 22.5 5 1.5" />
      <path d="M10.5 1.5v.5c0 3 1.6 5.2 1.4 8.4-.2 2.6-1.6 3.8-1.2 6.4.3 2 1.3 3.4 1.3 5.7" />
      <path d="M14.5 3.2c2.4-.6 5.2.6 5.3 2.7.1 1.9-1.9 3.6-4.1 3.7-2 .1-3.4-1-3.4-2.7 0-1.6.8-3.3 2.2-3.7z" />
      <circle cx="16" cy="6.3" r="0.6" />
      <path className="f" d="M5.4 10.6c1.3-1.4 4-1.3 4.9.4.8 1.6-.2 3.5-2 3.9-2 .4-3.8-.6-3.9-2.1 0-.8.4-1.6 1-2.2z" />
      <circle cx="7.4" cy="12.6" r="0.6" />
      <path d="M13.6 16.4c1.5-.6 3.6 0 3.9 1.8.3 1.7-1.2 3-3.2 3-1.6 0-2.7-1-2.6-2.3 0-1.1.8-2.1 1.9-2.5z" />
      <circle cx="14.4" cy="18.8" r="0.6" />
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
      <path className="f" d="M14 10.5h4l-1-3.5h-2z" />
    </>
  ),
  cologne: (
    <>
      <rect x="9" y="3" width="6" height="3.5" rx="1" />
      <path d="M10.5 6.5v3M13.5 6.5v3" />
      <rect className="f" x="5.5" y="9.5" width="13" height="11.5" rx="2" />
      <path d="M9 15.25h6" />
    </>
  ),
  minecraft: (
    <>
      <path className="f" d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
      <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
    </>
  ),
  zelda: <path className="f" d="M3 13V7h2V5h5v2h4V5h5v2h2v6h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2z" strokeLinejoin="miter" />,
  seattle: (
    <>
      <ellipse cx="12" cy="8" rx="6.5" ry="1.75" />
      <path d="M12 6.25V2" />
      <path d="M10 9.8l1 5.2-2 6M14 9.8l-1 5.2 2 6M8 21h8" />
    </>
  ),
  travel: (
    <>
      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <rect className="f" x="3.5" y="7" width="17" height="13" rx="2" />
      <path d="M8 7v13M16 7v13" />
    </>
  ),
  tunnel: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <rect x="7" y="7" width="10" height="10" rx="2" />
      <rect className="f" x="10" y="10" width="4" height="4" rx="1" />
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

/** A faint construction grid, every two units across the 24 grid the glyphs are drawn on. */
const GRID_D = Array.from({ length: 13 }, (_, i) => `M${i * 2} 0V24M0 ${i * 2}H24`).join('');

/**
 * The large version of a glyph, drawn stroke by stroke on a construction grid each time its slot opens.
 * Under reduced motion it is simply there. CSS animations only: nothing to clean up.
 */
function Art({ id }: { id: string }) {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const el = svg.current;
    if (!el || prefersReducedMotion()) return;
    const parts = Array.from(el.querySelector('.inv-art-draw')?.children ?? []) as SVGGeometryElement[];
    parts.forEach((p, i) => {
      const len = typeof p.getTotalLength === 'function' ? p.getTotalLength() : 0;
      p.style.setProperty('--len', `${Math.ceil(len) + 1}`);
      p.style.setProperty('--i', `${i}`);
    });
    el.style.setProperty('--n', `${parts.length}`);
    el.classList.add('is-drawing');
  }, []);
  return (
    <svg ref={svg} className="inv-art" viewBox="-1 -1 26 26" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path className="inv-art-grid" d={GRID_D} />
      <g className="inv-art-draw">{GLYPHS[id]}</g>
    </svg>
  );
}

function Photos({ item }: { item: AboutItem }) {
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
              sizes={n > 1 ? '(min-width: 960px) 14rem, 33vw' : '(min-width: 960px) 20rem, 100vw'}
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
function Clip({ clip, onRide }: { clip: NonNullable<AboutItem['clip']>; onRide?: () => void }) {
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
      <div className="inv-clip-ctl">
        <button type="button" className={`ctl${playing ? ' is-on' : ''}`} onClick={() => setPlaying((p) => !p)}>
          {playing ? 'Pause clip' : 'Play clip'}
        </button>
        {onRide && (
          <a href="#main" className="inv-ride" onClick={(e) => { e.preventDefault(); onRide(); }}>
            Ride the tunnel again <span aria-hidden="true">↑</span>
          </a>
        )}
      </div>
    </div>
  );
}

type Shown = Pick<AboutItem, 'label' | 'title' | 'note'>;

export default function Inventory({ tunnel = true }: { tunnel?: boolean }) {
  const [selected, setSelected] = useState(0);
  // Picked in the grid. The list view does not count: skipping to the end is not finding.
  const [found, setFound] = useState<Set<string>>(() => new Set([aboutItems[0].id]));
  const [listView, setListView] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [artist, setArtist] = useState<string | null>(null);
  const slots = useRef<(HTMLButtonElement | null)[]>([]);
  const focusNext = useRef<number | null>(null);

  const shown = (it: AboutItem): Shown => (!tunnel && it.offTunnel ? it.offTunnel : it);

  // Focus a slot once it is on screen again (after arrows, the Golf link or leaving the list view).
  useEffect(() => {
    if (focusNext.current === null || listView) return;
    const slot = slots.current[focusNext.current];
    focusNext.current = null;
    const preventScroll = quietFocus.current;
    quietFocus.current = false;
    if (!slot) return;
    slot.focus({ preventScroll });
  });

  // The tab itself announces the slot and the panel follows it, so the live region only says the count.
  const select = (i: number, focus = false) => {
    const item = aboutItems[i];
    const next = new Set(found);
    next.add(item.id);
    setFound(next);
    setSelected(i);
    if (focus) focusNext.current = i;
    const done = next.size === TOTAL && found.size < TOTAL ? ' All twelve found.' : '';
    setAnnounce(`${next.size} of ${TOTAL} found.${done}`);
  };

  // Links in the About intro open a slot: scroll to this section, pick the slot, focus its tab.
  // No id ("and nine more") opens the first slot not found yet.
  const quietFocus = useRef(false);
  const openRef = useRef<(d: OpenDetail) => void>(() => {});
  openRef.current = ({ id, chip }) => {
    let i = id ? aboutItems.findIndex((it) => it.id === id) : aboutItems.findIndex((it) => !found.has(it.id));
    if (i < 0) i = selected;
    setListView(false);
    if (chip) setArtist(chip);
    quietFocus.current = true;
    select(i, true);
    document.getElementById('off-the-clock')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };
  useEffect(() => {
    const onOpen = (e: Event) => openRef.current((e as CustomEvent<OpenDetail>).detail ?? {});
    window.addEventListener(OPEN, onOpen);
    return () => window.removeEventListener(OPEN, onOpen);
  }, []);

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
      setListView(true);
    }
  };

  const pickArtist = (chips: string[]) => {
    const pool = chips.filter((c) => c !== artist);
    setArtist(pool[Math.floor(Math.random() * pool.length)]);
  };

  // Straight back to the top: a long smooth scroll on the last click of the page feels slow.
  const ride = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('main')?.focus({ preventScroll: true });
  };

  const allFound = found.size === TOTAL;
  const item = aboutItems[selected];
  const cur = shown(item);

  const note = (it: AboutItem) => (
    <p className="inv-note">
      {shown(it).note}
      {it.jump && (
        <>
          {' '}
          <button type="button" className="inv-jump" onClick={() => jumpTo(it.jump!.to)}>{it.jump.label}</button>
          {it.jump.after}
        </>
      )}
    </p>
  );

  // The Music note says "Ask the button for one", so the button is there in the grid and in the list view.
  const picker = (it: AboutItem) =>
    it.picker && it.chips ? (
      <div className="inv-pick">
        <button type="button" className="ctl" onClick={() => pickArtist(it.chips!)}>Pick one for me</button>
        <span className="inv-pick-line" aria-live="polite">{artist ? `Put on ${artist}.` : ''}</span>
      </div>
    ) : null;

  const media = (it: AboutItem) => {
    if (it.photos) return <Photos item={it} />;
    if (it.clip) return <Clip clip={it.clip} onRide={tunnel ? ride : undefined} />;
    if (it.chips) {
      return (
        <div className="inv-chipbox">
          <div className="inv-art-mini"><Art id={it.id} /></div>
          <div className="inv-chipbox-in">
            <Chips chips={it.chips} lit={it.picker ? artist : null} />
            {picker(it)}
          </div>
        </div>
      );
    }
    return <div className="inv-art-box"><Art id={it.id} /></div>;
  };

  return (
    <div className="inv">
      <div className="inv-head">
        <div className="inv-head-text">
          <h2 id="inv-h">Off the clock</h2>
          <p>Twelve things that are not on the resume, more or less. Click one, or use the arrow keys.</p>
        </div>
        <div className="inv-status">
          <p className="inv-count">
            {listView ? (
              'Skipped to the end. Fair.'
            ) : allFound ? (
              <>All twelve found. You now know more about me than my resume does. Say hi: <a href={`mailto:${EMAIL}`} data-cursor="Mail">{EMAIL}</a></>
            ) : (
              `Found ${found.size} of ${TOTAL}`
            )}
          </p>
          <button type="button" className={`ctl inv-toggle${listView ? ' is-on' : ''}`} onClick={toggleList}>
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
                <h3>{shown(it).title}</h3>
                {note(it)}
                {it.chips && <Chips chips={it.chips} lit={it.picker ? artist : null} />}
                {picker(it)}
                <Photos item={it} />
                {it.clip && (
                  <img className="inv-list-poster" src={`${BASE}${it.clip.poster}`} alt={it.clip.label} loading="lazy" decoding="async" />
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <div className="inv-body">
          <div className="inv-grid" role="tablist" aria-labelledby="inv-h" onKeyDown={onKeyDown}>
            {aboutItems.map((it, i) => {
              const on = i === selected;
              return (
                <button
                  key={it.id}
                  id={`inv-tab-${it.id}`}
                  ref={(el) => { slots.current[i] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  aria-controls="inv-panel"
                  tabIndex={on ? 0 : -1}
                  className={`inv-slot${found.has(it.id) && !on ? ' is-seen' : ''}`}
                  data-cursor="Pick"
                  onClick={() => { if (!on) select(i); }}
                >
                  <Glyph id={it.id} />
                  <span className="inv-label">{shown(it).label}</span>
                  <span className="inv-dot" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="inv-pane" role="tabpanel" id="inv-panel" aria-labelledby={`inv-tab-${item.id}`}
            // A panel takes focus itself only when nothing inside it can (APG tabs pattern).
            tabIndex={item.picker || item.jump || item.clip ? undefined : 0}>
            <div className="inv-pane-in" key={item.id}>
              <div className="inv-pane-text">
                <p className="inv-kicker">{pad(selected + 1)} / {TOTAL} · {item.tag}</p>
                <h3>{cur.title}</h3>
                {note(item)}
              </div>
              <div className="inv-media">{media(item)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * One line for the About intro: three slots from the inventory and the rest, each a link that opens
 * its slot below. Without script the links still go to the section.
 */
export function OffClockTeaser() {
  const rest = TOTAL - new Set(aboutTeaser.map((t) => t.id)).size;
  const open = (e: MouseEvent<HTMLAnchorElement>, detail: OpenDetail) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent<OpenDetail>(OPEN, { detail }));
  };
  return (
    <div className="inv-teaser">
      <dt>Off the clock</dt>
      <dd>
        {aboutTeaser.map((t, i) => (
          <span key={t.text}>
            <a href="#off-the-clock" className="inv-teaser-link" onClick={(e) => open(e, { id: t.id, chip: t.chip })}>
              <Glyph id={t.id} />{t.text}
            </a>
            {i < aboutTeaser.length - 2 ? ', ' : i === aboutTeaser.length - 2 ? ' and ' : ''}
          </span>
        ))}
        {', plus '}
        <a href="#off-the-clock" className="inv-teaser-link is-more" onClick={(e) => open(e, {})}>
          {WORDS[rest] ?? rest} more
        </a>
      </dd>
    </div>
  );
}
