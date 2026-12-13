import { featured, type Featured } from './home';
import { caseStudies } from './work';

const additions: Featured[] = [
  {
    slug: 'hands-free-reading', title: 'Hands-free reading',
    kicker: 'HCDE studio · voice and gesture · two weeks',
    problem: 'Reading in bed should feel restful. What if you could turn a page without leaving a comfortable position?',
    call: 'Test the behavior first. A hidden teammate simulated recognition while three participants tried voice commands and gestures under a ceiling projection.',
    image: { src: 'ebook-ceiling-projection.webp', alt: 'A book library projected onto the ceiling during the hands-free reading study', pos: '50% 50%' },
  },
  {
    slug: 'artisancrafts', title: 'ArtisanCrafts',
    kicker: 'IBM UX Design Capstone · Figma prototype · 2026',
    problem: 'A handmade object has a story. A marketplace should make it as easy to understand the maker as it is to find a product.',
    call: 'Bring trust information into the shopping journey: visible materials, maker stories, product details and a clear route from discovery to checkout. A course concept built around a fictional persona, not yet tested with shoppers.',
    image: { src: 'artisan-cover.webp', alt: 'The ArtisanCrafts high-fidelity handmade marketplace design', pos: '50% 0%' },
  },
];

/** One canonical ordering, shared by every visual treatment. */
export const portfolioFeatured: Featured[] = caseStudies.map((project) =>
  featured.find((f) => f.slug === project.slug) || additions.find((f) => f.slug === project.slug)!,
).filter(Boolean);
