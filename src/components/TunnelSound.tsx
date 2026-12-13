import { useEffect, useId, useRef, useState } from 'react';
import { ROI_SPOTIFY_TRACK_ID, roi } from '../data/roi';
import { TunnelAudio } from '../visuals/gallery/tunnelAudio';

/**
 * Sound for the tunnel hero, off on every visit: a "Sound off / Sound on" toggle in line with the hero's controls,
 * and a "Play Roi, Videoclub" panel. Nothing audible and no AudioContext before the first click; no Spotify request
 * before the panel opens. Mounted inside .hm-hero-wrap by Home when the tunnel is the hero.
 */
export default function TunnelSound() {
  const dock = useRef<HTMLDivElement>(null);
  const audio = useRef<TunnelAudio | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const panelId = useId();
  const headId = useId();

  useEffect(() => () => { audio.current?.dispose(); audio.current = null; }, []);

  const setSound = (next: boolean) => {
    if (next) {
      const root = dock.current?.parentElement;
      if (!root) return;
      audio.current ??= new TunnelAudio(root);
      if (!audio.current.enable()) { setUnsupported(true); return; }
    } else audio.current?.disable();
    setOn(next);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  // Playing Roi takes over: the ambience fades out and stays off until the visitor turns it back on.
  const openRoi = () => {
    if (open) { close(); return; }
    if (on) setSound(false);
    setOpen(true);
  };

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
          <button type="button" className="ts-btn ts-sound" aria-pressed={on} disabled={unsupported} onClick={() => setSound(!on)}>
            <span className="ts-meter" aria-hidden="true"><i /><i /><i /></span>
            {unsupported ? 'No sound here' : on ? 'Sound on' : 'Sound off'}
          </button>
          <button type="button" className="ts-btn ts-roi-btn" ref={trigger} aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={openRoi}>
            Play Roi, Videoclub
          </button>
        </div>

        {open && (
          <div className="ts-roi" id={panelId} role="dialog" aria-labelledby={headId}>
            <div className="ts-drive" aria-hidden="true"><span className="ts-drive-road" /><span className="ts-drive-lights" /></div>
            <div className="ts-roi-body">
              <p className="ts-roi-kicker">On the drive</p>
              <h2 className="ts-roi-title" id={headId}>{roi.title}<span>, {roi.artist}</span></h2>
              <p className="ts-roi-line">{roi.line}</p>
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
