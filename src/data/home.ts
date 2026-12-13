export type Featured = {
  slug: string; title: string; kicker: string; problem: string; call: string;
  image: { src: string; alt: string; pos: string };
};

/** All five case studies, each with the problem and the decision that mattered. */
export const featured: Featured[] = [
  {
    slug: 'eventully',
    title: 'Eventully',
    kicker: 'Founder · previously deployed at eventully.org · since 2024',
    problem: 'UW has 1,231 student organizations, and students still struggled to find the ones that fit them. Supply was never the problem. Discovery was.',
    call: 'User testing shaped two discovery paths: search and filters for students with a goal, guided preferences for students still exploring, and explainable recommendations from the same campus directory.',
    image: { src: 'eventully-landing.webp', alt: 'Eventully landing page: Find Your People, Run Your Club, with an AI search preview and a club match score', pos: '0% 35%' },
  },
  {
    slug: 'superpowr',
    title: 'Superpowr.ai',
    kicker: 'Product Design & Development Intern · summer 2026 · shipped to production',
    problem: 'People stalled at the front door and in the main room: a landing page that did not explain the product, and a testing flow they could not get through.',
    call: 'Not a visual refresh. I rebuilt the flows around where people got stuck, owned the IA, wireframes and hi-fi, then built it with engineering until it shipped. Light and dark modes, worked to WCAG guidelines.',
    image: { src: 'superpowr-dark.webp', alt: 'The Superpowr landing page in dark mode: Hire the right people faster, with a fingerprint match card', pos: '50% 30%' },
  },
  {
    slug: 'painsights',
    title: 'PainSights',
    kicker: 'FigBuild 2026 · speculative clinical design · team of three',
    problem: 'Pain is almost entirely self-reported. Sedated, unconscious and nonverbal patients cannot report it at all.',
    call: 'We designed for the clinician, not the patient. The patient wears the sensor; the doctor sees where it hurts, how much, and who to see first.',
    image: { src: 'painsights-scan.webp', alt: 'PainSights after a scan: a body model with pain regions glowing and a ranked list of detected pain points', pos: '40% 20%' },
  },
  {
    slug: 'hands-free-reading',
    title: 'Hands-free reading',
    kicker: 'HCDE studio · two-week prototype · team of three',
    problem: 'Holding a tablet in bed can interrupt a comfortable reading position. Could someone lie back, keep their hands free, and still feel in control of a book?',
    call: 'Voice for book actions, gestures for page turns, the book projected on the ceiling. To test the behavior before building recognition, a hidden teammate played the system for three participants in a Wizard of Oz study. Comfort was promising; interest was mixed.',
    image: { src: 'ebook-ceiling-projection.webp', alt: 'An eBook library projected onto the ceiling of a darkened room during a Wizard of Oz test', pos: '52% 40%' },
  },
  {
    slug: 'artisancrafts', title: 'ArtisanCrafts',
    kicker: 'IBM UX Design Capstone · marketplace concept · spring 2026',
    problem: 'Buying handmade online can hide the maker, material and process behind an object.',
    call: 'Use the course brief and a fictional buyer persona to connect discovery, maker stories and checkout. The prototype makes a design hypothesis tangible; it has not been validated in a shopper study.',
    image: { src: 'artisan-cover.webp', alt: 'ArtisanCrafts handmade marketplace Figma concept', pos: '50% 0%' },
  },
];

export const timeline = [
  { when: '2026', what: 'Superpowr.ai, Product Design & Development Intern', note: 'June to September. Led the end-to-end redesign of an AI career-discovery platform and shipped it as production front-end.' },
  { when: '2026', what: 'FigBuild, PainSights', note: 'March. Designed the clinical dashboard and built the hi-fi Figma prototype. Presented at FigBuild.' },
  { when: '2026', what: 'IBM UX Design Capstone, ArtisanCrafts', note: 'Spring. Course brief analysis, a fictional buyer persona, competitive analysis, journey mapping, information architecture and an interactive marketplace prototype. Research hypotheses await validation.' },
  { when: '2025', what: 'University of Washington, UX Research Assistant', note: 'March to August. Synthesized 100+ studies on resilience in aviation into visualizations for a peer-reviewed publication.' },
  { when: '2024', what: 'Eventully, Founder', note: 'June onward. Research, design and a Flask and Tailwind CSS build. Previously deployed at eventully.org; the public service is currently offline.' },
  { when: '2024', what: 'Pathways Bloodworks, Data & UX Research Intern', note: 'June to September. Mapped the donor journey, built retention dashboards, ran segmentation in Python and SQL for campaigns tied to a 35% rise in donor turnout.' },
  { when: '2023', what: 'Started HCDE at the University of Washington', note: 'Research methods paired with front-end code from the first year.' },
];

export const photos = [
  { src: 'portrait-kerry-park.webp', alt: 'Ujjawal at Kerry Park at sunset, Space Needle behind', cap: 'Kerry Park' },
  { src: 'skyline-night.webp', alt: 'Ujjawal at night in front of the Seattle skyline reflected in the water', cap: 'Lake Union' },
  { src: 'rainier-vista.webp', alt: 'Mount Rainier above the trees, seen past Drumheller Fountain on the UW campus', cap: 'Rainier Vista, UW' },
  { src: 'fuji-golf.webp', alt: 'Ujjawal on a golf course with Mount Fuji behind', cap: 'Fuji' },
  { src: 'st-peters.webp', alt: 'Ujjawal leaning on a railing inside the dome of St. Peter’s Basilica', cap: 'St. Peter’s, Rome' },
];

