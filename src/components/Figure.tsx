import { useRef, type CSSProperties, type ReactNode } from 'react';

/** The closed list of source tags a caption may carry (DESIGN.md section 5). */
export type SourceTag =
  | 'LOCAL RUN'
  | 'LIVE SITE'
  | 'FIGMA PROTOTYPE'
  | 'FIGMA CONCEPT'
  | 'FIGMA'
  | 'PHOTO'
  | 'DOCUMENT'
  | 'FILM'
  | 'ILLUSTRATIVE'
  | 'PROTOTYPE CONTENT'
  | 'PERSONA'
  | 'PROPOSED';

export type FigureKind = 'capture' | 'film' | 'document' | 'photo' | 'figure';

type FigureProps = {
  src: string;
  alt: string;
  /** One sentence under the medium. With `tag`, it reads `[TAG]  sentence`. */
  caption?: ReactNode;
  tag?: SourceTag;
  /** What the medium is; sets radius, border, shadow and background. Defaults to `capture`. */
  kind?: FigureKind;
  /** Natural pixel size. Reserves the space and caps the height at the stage height. */
  w?: number;
  h?: number;
  /** Load at once (the first medium on a page). */
  eager?: boolean;
  /** Tall media: a 16:10 window on the top of the image with a fade and a "View full page" lightbox. */
  crop?: boolean;
  /** Photos: crop to this aspect ratio with object-fit cover, for example "3 / 2". */
  ratio?: string;
  /** Resolution cap in CSS pixels (never above 1.25x natural width). */
  maxW?: number;
  /** object-position for crops and photos. */
  pos?: string;
  className?: string;
};

/** `[TAG]  sentence`: the one caption style for every medium. */
export function Caption({ tag, children, className, as = 'figcaption' }: { tag?: SourceTag | string; children?: ReactNode; className?: string; as?: 'figcaption' | 'p' }) {
  if (!tag && !children) return null;
  const Tag = as;
  return (
    <Tag className={`fig-cap${className ? ` ${className}` : ''}`}>
      {tag && <span className="fig-tag">{tag}</span>}
      {children}
    </Tag>
  );
}

/** A native <dialog> lightbox for the full height of a tall image. Esc closes it and focus returns to the opener. */
export function FullPage({ src, alt, label = 'View full page' }: { src: string; alt: string; label?: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const open = () => dlg.current?.showModal();
  const close = () => {
    dlg.current?.close();
  };
  return (
    <>
      <button type="button" ref={opener} className="fig-full" onClick={open}>
        {label}
        <span className="sr-only">: {alt}</span>
      </button>
      <dialog
        ref={dlg}
        className="lightbox"
        aria-label={alt}
        onClose={() => opener.current?.focus({ preventScroll: true })}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="lightbox-bar">
          <span className="fig-tag">Full page</span>
          <button type="button" className="lightbox-close" onClick={close} autoFocus>
            Close <kbd aria-hidden="true">Esc</kbd>
          </button>
        </div>
        <div className="lightbox-scroll">
          <img src={src} alt={alt} loading="lazy" decoding="async" />
        </div>
      </dialog>
    </>
  );
}

/**
 * Every medium in a case study goes through this one figure and declares one kind (DESIGN.md section 5).
 * The old call shape (src, alt, caption, w, h, eager) still works and reads as a `capture`.
 */
export default function Figure({ src, alt, caption, tag, kind = 'capture', w, h, eager, crop, ratio, maxW, pos, className }: FigureProps) {
  const sized = Boolean(w && h);
  const ar = crop ? 1.6 : sized ? w! / h! : undefined;
  const style = {
    ...(ar ? { '--ar': ar } : null),
    ...(maxW ? { '--maxw': `${maxW}px` } : null),
    ...(ratio ? { '--ratio': ratio } : null),
  } as CSSProperties;
  const cls = ['fig', 'cs-fig', `fig-${kind}`, crop ? 'is-crop' : '', ratio ? 'is-ratio' : '', sized || crop ? 'is-sized' : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <figure className={cls} style={style}>
      <div className="fig-media">
        <img
          src={src}
          alt={alt}
          width={w}
          height={h}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          style={pos ? { objectPosition: pos } : undefined}
        />
      </div>
      {(caption || tag || crop) && (
        <Caption tag={tag}>
          {caption}
          {crop && <FullPage src={src} alt={alt} />}
        </Caption>
      )}
    </figure>
  );
}
