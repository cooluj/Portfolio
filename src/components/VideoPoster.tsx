import { useEffect, useRef, useState } from 'react';

type Props = {
  /** The YouTube video id, e.g. "32cEmziZfrg". */
  youtubeId: string;
  /** Names the video for the play button ("Play video: <title>") and the iframe. */
  title: string;
  /** Poster image URL, shown until the visitor presses play. */
  poster: string;
  posterAlt: string;
};

/**
 * Click-to-play video. Nothing loads from YouTube until the visitor presses play; then the
 * youtube-nocookie player fades in over the poster on a dark frame, so there is no white flash.
 */
export default function VideoPoster({ youtubeId, title, poster, posterAlt }: Props) {
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (ready) frame.current?.focus({ preventScroll: true });
  }, [ready]);

  const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0&playsinline=1`;
  return (
    <div className={`vp${playing ? ' is-playing' : ''}${ready ? ' is-ready' : ''}`}>
      <img className="vp-poster" src={poster} alt={posterAlt} loading="lazy" decoding="async" />
      {playing ? (
        <iframe
          ref={frame}
          className="vp-frame"
          src={src}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setReady(true)}
        />
      ) : (
        <button type="button" className="vp-play" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
          <span className="vp-disc" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" /></svg>
          </span>
          <span className="vp-label" aria-hidden="true">Play video</span>
        </button>
      )}
      {playing && !ready && <span className="vp-wait mono-label" role="status">Loading video</span>}
    </div>
  );
}
