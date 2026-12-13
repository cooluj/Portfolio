export type CaseStudy = {
  slug: 'eventully' | 'superpowr' | 'painsights' | 'hands-free-reading' | 'artisancrafts';
  title: string;
  cat: string;
  year: string;
  sum: string;
  thumb: { src: string; alt: string; pos?: string };
};

export const caseStudies: CaseStudy[] = [
  {
    slug: 'eventully',
    title: 'Eventully',
    cat: 'Founder · Product design and build',
    year: 'Since 2024',
    sum: 'UW has 1,231 student organizations and students still said there was nothing to do. I built the platform that fixes discovery, and testing told me it had two kinds of user, not one.',
    thumb: { src: 'eventully-landing.webp', alt: 'Eventully landing page', pos: '0% 30%' },
  },
  {
    slug: 'superpowr',
    title: 'Superpowr.ai',
    cat: 'Product Design & Development Intern',
    year: 'Summer 2026',
    sum: 'People stalled at the front door and in the main room. I rebuilt the testing flow and landing page around where they got stuck, then shipped it with engineering.',
    thumb: { src: 'superpowr-dark.webp', alt: 'The Superpowr landing page in dark mode', pos: '50% 30%' },
  },
  {
    slug: 'painsights',
    title: 'PainSights',
    cat: 'FigBuild · Speculative design',
    year: 'Mar 2026',
    sum: 'Pain is the one thing in medicine that is only self-reported. A clinician platform that reads it directly, so a doctor can see where it hurts and how much, even when the patient cannot say.',
    thumb: { src: 'painsights-scan.webp', alt: 'PainSights body map after a scan, with pain regions glowing', pos: '40% 20%' },
  },
  {
    slug: 'hands-free-reading',
    title: 'Hands-free reading',
    cat: 'Voice, gesture and behavioral prototyping',
    year: 'Two-week studio project',
    sum: 'A Wizard of Oz study of voice and gesture controls for reading in bed, with three participants and a ceiling-projected interface.',
    thumb: { src: 'ebook-ceiling-projection.webp', alt: 'An eBook library projected onto the ceiling during behavioral testing', pos: '50% 50%' },
  },
  {
    slug: 'artisancrafts',
    title: 'ArtisanCrafts',
    cat: 'IBM UX Design Capstone · Marketplace concept',
    year: '2026',
    sum: 'A handmade marketplace that puts the maker, materials and purchase details in view. An end-to-end Figma capstone exploring discovery, product evaluation and checkout.',
    thumb: { src: 'artisan-cover.webp', alt: 'ArtisanCrafts handmade marketplace with ceramic bowls, linen bags and maker stories', pos: '50% 40%' },
  },
];

export const otherWork: { name: string; cat: string; desc: string; link?: string }[] = [
  { name: 'ArtisanCrafts', cat: 'IBM UX Capstone · 2026', desc: 'A trust-first marketplace for handmade goods. Research, personas, usability testing and a full design system.', link: 'https://www.figma.com/proto/sHDOwDL5KibuqUGIvdLora/Prototyping-ArtisansCrafts?node-id=47-7&starting-point-node-id=47%3A7' },
  { name: 'Seattle Center', cat: 'Identity redesign', desc: 'An identity redesign for the Seattle Center campus.' },
  { name: 'Pathfinder', cat: 'AI · Python', desc: 'Graph-traversal pathfinding in a maze. BFS at the core, with greedy, A* and uniform-cost search compared against it.' },
  { name: 'Autonomous RC', cat: 'Hardware · Arduino', desc: 'RC cars and motorboats that drive themselves. Hardware and software integration where failures are loud and lessons are physical.' },
];


// Most recent first, so the strongest work is what people see before they stop scrolling.
export const journey = [
  { n: '01', year: '2026', body: 'Product Design & Development intern at Superpowr.ai, June to September: led the redesign of an AI-powered career-discovery platform and shipped it as production front-end with the team. Rebuilt and launched Eventully at eventully.org. Designed PainSights at FigBuild, Figma’s student design-a-thon, and ArtisanCrafts for the IBM UX Design Capstone.', tags: ['Superpowr.ai', 'Eventully', 'FigBuild'] },
  { n: '02', year: '2025', body: 'UX Research Assistant at UW, March to August: synthesized findings from 100+ studies on mental health and resilience in high-performance aviation, and turned them into data visualizations for a peer-reviewed publication.', tags: ['Research', 'Data visualization'] },
  { n: '03', year: '2024', body: 'Founded Eventully in June. Data & UX Research intern at Pathways Bloodworks: mapped the donor journey, built dashboards that exposed retention drop-off, and ran segmentation in Python and SQL for campaigns tied to a 35% increase in donor turnout.', tags: ['Founder', 'Python', 'SQL'] },
  { n: '04', year: '2023', body: 'Started at UW in HCDE. Learned research methods and began pairing them with front-end code instead of treating them as separate skills. Joined the Autonomous Vehicle team: Arduino, Raspberry Pi, hardware that fails loudly.', tags: ['HCDE', 'Figma', 'Arduino'] },
  { n: '05', year: '2022', body: 'First real exposure to building things. Fundamentals, logic, and the realization that I liked making the thing more than talking about it.', tags: ['Foundations'] },
];

export const marqueeWords = [
  'CLARITY OVER CLEVERNESS', 'RESEARCH THEN BUILD', 'SHIP AND ITERATE',
  'ACCESSIBLE BY DEFAULT', 'REDUCE COGNITIVE LOAD', 'SYSTEMS, NOT SCREENS',
];
