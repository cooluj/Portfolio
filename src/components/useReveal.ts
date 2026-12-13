import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Adds `.in` to `.rv` and `.j-entry` elements as they enter the viewport. Re-runs per route. */
export function useReveal() {
  const { pathname } = useLocation();
  useEffect(() => {
    const pending = new Set(document.querySelectorAll('.rv:not(.in), .j-entry:not(.in)'));
    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
      pending.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            pending.delete(e.target);
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '-10% 0px' },
    );
    pending.forEach((el) => io.observe(el));

    // A fully clipped section can be missed when scrolling past its leading edge.
    // Check its layout bounds as well, so jumping into a long section reveals it.
    let frame = 0;
    const checkViewport = () => {
      frame = 0;
      pending.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth) {
          el.classList.add('in');
          pending.delete(el);
          io.unobserve(el);
        }
      });
    };
    const scheduleCheck = () => {
      if (pending.size && !frame) frame = requestAnimationFrame(checkViewport);
    };
    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck);
    scheduleCheck();
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
