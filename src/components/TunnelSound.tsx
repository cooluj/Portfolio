import { useEffect, useId, useRef, useState } from 'react';
import { ROI_SPOTIFY_TRACK_ID, roi } from '../data/roi';
import { TunnelAudio, type SoundState } from '../visuals/gallery/tunnelAudio';

const KEY = 'tunnel-sound';
/** Controls that handle their own click, so their press is not also read as "start". */
const SKIP = '.ts-sound';
// Storage can be missing or throw (private windows, blocked site data): sound then simply starts on as usual.
const readMuted = () => { try { return window.localStorage.getItem(KEY) === 'off'; } catch { return false; } };
const writeMuted = (m: boolean) => { try { if (m) window.localStorage.setItem(KEY, 'off'); else window.localStorage.removeItem(KEY); } catch { /* not remembered */ } };

/**
 * Sound for the tunnel hero, on by default and quiet: Ujjawal's instrumental of "Roi" fades in from silence on the
 * visitor's first click, tap or key press (browsers allow nothing before that, so nothing is created or fetched).
 * "Sound on / Sound off" mutes it, and the choice is remembered. Its accessible name stays "Sound" and aria-pressed
 * carries the state, so screen readers hear "Sound, pressed" rather than "Sound off, not pressed".
 * The song note ("Now playing" only while it really plays) opens a small panel about it with a Spotify link; it never
 * mutes the bed and makes no Spotify request before it opens. If loading fails, the toggle offers a retry.
 * Mounted inside .hm-hero-wrap by Home when the tunnel is the hero. The row takes the width of the hero's control row
 * above it, so the two read as one block.
 */
export default function TunnelSound() {
  const dock = useRef<HTMLDivElement>(null);
  const audio = useRef<TunnelAudio | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [muted, setMuted] = useState(readMuted);
  const [state, setState] = useState<SoundState>(() => (muted ? 'muted' : 'waiting'));
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const headId = useId();
  const startMuted = useRef(muted);

  useEffect(() => {
    const root = dock.current?.parentElement;
    if (!root) return;
    audio.current = new TunnelAudio(root, startMuted.current, setState, SKIP);
    return () => { audio.current?.dispose(); audio.current = null; };
  }, []);

  // Match the width of the hero's control row (it can mount later and its labels change).
  useEffect(() => {
    const el = dock.current, root = el?.parentElement;
    if (!el || !root) return;
    let watched: Element | null = null;
    const ro = new ResizeObserver(([e]) => { el.style.setProperty('--ts-hud-w', `${Math.round(e.borderBoxSize?.[0]?.inlineSize ?? e.target.getBoundingClientRect().width)}px`); });
    const find = () => {
      const c = root.querySelector('.gallery-controls');
      if (c === watched) return;
      if (watched) ro.unobserve(watched);
      watched = c;
      if (c) ro.observe(c); else el.style.removeProperty('--ts-hud-w');
    };
    const mo = new MutationObserver(find);
    mo.observe(root, { childList: true, subtree: true });
    find();
    return () => { mo.disconnect(); ro.disconnect(); };
  }, []);

  const retry = () => {
    // A fresh engine, started from this click (a user activation), after a failed fetch or decode.
    const root = dock.current?.parentElement;
    if (!root) return;
    audio.current?.dispose();
    const a = new TunnelAudio(root, false, setState, SKIP);
    audio.current = a;
    startMuted.current = false;
    writeMuted(false);
    setMuted(false);
    if (!a.setMuted(false)) setState('error');
  };

  const toggle = () => {
    if (state === 'error') { retry(); return; }
    const next = !muted;
    startMuted.current = next;
    writeMuted(next);
    setMuted(next);
    if (audio.current && !audio.current.setMuted(next)) setState('error');
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  // The song is already the bed, so the panel only tells about it; the sound stays as it is.
  const toggleRoi = () => { if (open) close(); else setOpen(true); };

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="ts-dock" ref={dock}>
      <div className="ts-stick">
        <div className="ts-bar" role="group" aria-label="Sound">
          {state === 'error' ? (
            <button type="button" className="ts-btn ts-sound" data-error="" onClick={toggle}>
              <span className="ts-meter" aria-hidden="true"><i /><i /><i /></span>
              Retry sound
            </button>
          ) : (
            <button
              type="button" className="ts-btn ts-sound" aria-pressed={!muted}
              data-live={state === 'playing' ? '' : undefined} onClick={toggle}
            >
              <span className="ts-meter" aria-hidden="true"><i /><i /><i /></span>
              Sound<span className="ts-state" aria-hidden="true">{muted ? 'off' : 'on'}</span>
            </button>
          )}
          <button type="button" className="ts-btn ts-roi-btn" ref={trigger} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={toggleRoi}>
            <span className="ts-np">{state === 'playing' ? 'Now playing' : 'Song'}:</span> {roi.title}, {roi.artist}
          </button>
        </div>

        {open && (
          <div className="ts-roi" id={panelId} role="dialog" aria-labelledby={headId}>
            <div className="ts-drive" aria-hidden="true"><span className="ts-drive-road" /><span className="ts-drive-lights" /></div>
            <div className="ts-roi-body">
              <p className="ts-roi-kicker">{state === 'playing' ? 'Now playing' : 'The sound of this page'}</p>
              <h2 className="ts-roi-title" id={headId}>{roi.title}<span>, {roi.artist}</span></h2>
              <p className="ts-roi-note">{roi.note}</p>
              {ROI_SPOTIFY_TRACK_ID ? (
                <iframe
                  className="ts-roi-embed"
                  src={roi.embed(ROI_SPOTIFY_TRACK_ID)}
                  title={`${roi.title} by ${roi.artist} on Spotify`}
                  width="100%" height="80" loading="lazy"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                />
              ) : null}
              <div className="ts-roi-actions">
                <a className="ts-roi-link" href={ROI_SPOTIFY_TRACK_ID ? roi.open(ROI_SPOTIFY_TRACK_ID) : roi.search} target="_blank" rel="noopener noreferrer">
                  {ROI_SPOTIFY_TRACK_ID ? 'Open in Spotify' : 'Listen on Spotify'}<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden="true">↗</span>
                </a>
                <button type="button" className="ts-btn ts-roi-close" ref={closeBtn} onClick={() => close()}>Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
