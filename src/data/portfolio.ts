import { featured, type Featured } from './home';
import { caseStudies } from './work';

/** One canonical ordering, shared by every visual treatment. The copy lives only in `featured` in home.ts: edit it there. */
export const portfolioFeatured: Featured[] = caseStudies
  .map((project) => featured.find((f) => f.slug === project.slug))
  .filter((f): f is Featured => Boolean(f));
