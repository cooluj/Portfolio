import { useEffect } from 'react';

/** Where the site lives. og:url is always absolute, whatever base the current build was made with. */
const SITE = 'https://ujjawalportfolio.com/';

/** Writes a value into one head tag, creating the tag if index.html did not ship it. */
function setTag(selector: string, make: () => HTMLMetaElement, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = make();
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

const meta = (attr: 'name' | 'property', key: string, content: string) =>
  setTag(`meta[${attr}="${key}"]`, () => {
    const el = document.createElement('meta');
    el.setAttribute(attr, key);
    return el;
  }, content);

/**
 * Per-route head: the tab title, the description, the Open Graph title, description and url, and the
 * canonical link. `noindex` adds a robots noindex tag while the page is mounted (the 404).
 * Call it once at the top of each page component. The title is used as given; pass the full string,
 * suffix included, so the tab reads exactly what you wrote.
 */
export function useHead(title: string, description: string, opts: { noindex?: boolean } = {}) {
  const { noindex = false } = opts;
  useEffect(() => {
    document.title = title;
    meta('name', 'description', description);
    meta('property', 'og:title', title);
    meta('property', 'og:description', description);
    meta('name', 'twitter:title', title);
    meta('name', 'twitter:description', description);
    // Strip the build's base so the route is appended to the real site URL.
    const base = import.meta.env.BASE_URL;
    const path = location.pathname.startsWith(base) ? location.pathname.slice(base.length) : location.pathname.replace(/^\//, '');
    meta('property', 'og:url', SITE + path);
    // Each route is its own canonical page, not a duplicate of home.
    let canon = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement('link');
      canon.rel = 'canonical';
      document.head.appendChild(canon);
    }
    canon.href = SITE + path;
    if (!noindex) return;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.appendChild(robots);
    return () => robots.remove();
  }, [title, description, noindex]);
}
