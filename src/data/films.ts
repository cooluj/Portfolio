// Films manifest: case-study films and the stills they are built from.
// Stills are real frames exported from the original Figma files (1x renders),
// converted to WebP by scripts/film/figma-stills.sh. Paths are relative to public/.

export type Still = { src: string; alt: string; label: string; w: number; h: number };

export type Film = {
  slug: string;
  src: string;
  srcMobile: string;
  poster: string;
  width: number;
  height: number;
  duration: number;
  caption: string;
  chapters: { t: number; label: string }[];
};

// Case-study films, rendered frame by frame by scripts/film/render.mjs (see scripts/film/README.md).
export const films: Record<string, Film> = {
  // Built from stills of a local run of the real Eventully codebase (scripts/film/eventully/).
  eventully: {
    slug: 'eventully',
    src: 'videos/eventully-film.mp4',
    srcMobile: 'videos/eventully-film-960.mp4',
    poster: 'videos/eventully-film-poster.webp',
    width: 1440,
    height: 900,
    duration: 56.9,
    caption: 'Recorded from a local run of the Eventully codebase with its seeded directory of 1,231 UW organizations.',
    chapters: [
      { t: 3.6, label: 'Landing' },
      { t: 9.0, label: 'Onboarding' },
      { t: 14.6, label: 'Matches' },
      { t: 21.2, label: 'A club' },
      { t: 27.6, label: 'Events and RSVP' },
      { t: 35.2, label: 'The directory' },
      { t: 41.8, label: 'Officer tools' },
    ],
  },
  // Built from captures of the original and redesigned Superpowr homepage and the Figma redesign concept
  // (scripts/film/superpowr/). The live site cannot be reached from the render machine, so nothing is recorded live.
  superpowr: {
    slug: 'superpowr',
    src: 'videos/superpowr-film.mp4',
    srcMobile: 'videos/superpowr-film-960.mp4',
    poster: 'videos/superpowr-film-poster.webp',
    width: 1440,
    height: 900,
    duration: 45.4,
    caption: 'Built from captures of the original and redesigned homepage and the Figma redesign concept.',
    chapters: [
      { t: 3.6, label: 'Before' },
      { t: 8.4, label: 'After' },
      { t: 12.2, label: 'Light and dark' },
      { t: 18.2, label: 'The concept' },
      { t: 30.2, label: 'The research question' },
    ],
  },
  // Built from real frames of the team's FigBuild 2026 Figma prototype plus two real photos, the 3D-printed
  // mock headset and the team (scripts/film/painsights/). Follows the prototype's flow from queue to report; the
  // prototype's sample values differ between screens (the report is a template), and the film says so on screen.
  painsights: {
    slug: 'painsights',
    src: 'videos/painsights-film.mp4',
    srcMobile: 'videos/painsights-film-960.mp4',
    poster: 'videos/painsights-film-poster.webp',
    width: 1440,
    height: 900,
    duration: 46.5,
    caption: 'Walkthrough of the team’s high-fidelity Figma prototype from FigBuild 2026; patient names and readings are prototype content.',
    chapters: [
      { t: 5.6, label: 'The queue' },
      { t: 11.0, label: 'The patient' },
      { t: 18.2, label: 'The scan' },
      { t: 24.5, label: 'The pain map' },
      { t: 33.5, label: 'The report' },
    ],
  },
  // Hands-free reading: a motion explainer. The recorded test session is on YouTube and cannot be used here, so the film is
  // built from the team's three photos of the behavioral prototype plus drawn diagrams (scripts/film/hands-free-reading/).
  'hands-free-reading': {
    slug: 'hands-free-reading',
    src: 'videos/hands-free-reading-film.mp4',
    srcMobile: 'videos/hands-free-reading-film-960.mp4',
    poster: 'videos/hands-free-reading-film-poster.webp',
    width: 1440,
    height: 900,
    duration: 44.6,
    caption: 'Motion explainer built from the team’s photos of the behavioral prototype; the recorded test session is linked on the page.',
    chapters: [
      { t: 4.2, label: 'The setup' },
      { t: 11.0, label: 'How the illusion works' },
      { t: 19.4, label: 'Two inputs, two jobs' },
      { t: 27.0, label: 'What we heard' },
      { t: 34.4, label: 'The projection' },
    ],
  },
};

// Short seamless loops for autoplay at the top of a case study (no sound, no chapters).
export const loops: Record<string, Film> = {
  eventully: {
    slug: 'eventully-loop',
    src: 'videos/eventully-loop.mp4',
    srcMobile: 'videos/eventully-loop-960.mp4',
    poster: 'videos/eventully-loop-poster.webp',
    width: 1440,
    height: 900,
    duration: 10,
    caption: 'Recorded from a local run of the Eventully codebase: the recommendations page, with each match score and the reasons behind it.',
    chapters: [],
  },
  superpowr: {
    slug: 'superpowr-loop',
    src: 'videos/superpowr-loop.mp4',
    srcMobile: 'videos/superpowr-loop-960.mp4',
    poster: 'videos/superpowr-loop-poster.webp',
    width: 1440,
    height: 900,
    duration: 10,
    caption: 'Built from captures of the redesigned production homepage in light and dark, two frames of the Figma redesign concept and the supplied capture of the original homepage.',
    chapters: [],
  },
  painsights: {
    slug: 'painsights-loop',
    src: 'videos/painsights-loop.mp4',
    srcMobile: 'videos/painsights-loop-960.mp4',
    poster: 'videos/painsights-loop-poster.webp',
    width: 1440,
    height: 900,
    duration: 10,
    caption: 'From the team’s high-fidelity Figma prototype from FigBuild 2026: the pain map after a scan, the generated report, the patient queue, the flagged patient’s profile and the scan screen. Patient names and readings are prototype content.',
    chapters: [],
  },
  'hands-free-reading': {
    slug: 'hands-free-reading-loop',
    src: 'videos/hands-free-reading-loop.mp4',
    srcMobile: 'videos/hands-free-reading-loop-960.mp4',
    poster: 'videos/hands-free-reading-loop-poster.webp',
    width: 1440,
    height: 900,
    duration: 10,
    caption: 'Built from the team’s photos of the behavioral prototype: the eBook projected on the ceiling, the reader’s spot beneath it, and the iPad a hidden teammate operated. The recorded test session is linked on the page.',
    chapters: [],
  },
};

export const stills: Record<string, Still[]> = {
  // PainSights, FigBuild prototype (Figma). Patients, vitals and scores are sample data in the prototype.
  painsights: [
    { src: 'images/painsights-step-01-queue.webp', label: 'Patient queue', w: 1722, h: 1107, alt: 'PainSights Figma prototype: the patient queue, with sample patient cards sorted by priority and flagged when a scan is required' },
    { src: 'images/painsights-step-02-add-patient.webp', label: 'Add a patient', w: 1722, h: 1113, alt: 'PainSights Figma prototype: the add new patient dialog over the queue, with fields for name, age, gender, priority and presenting condition' },
    { src: 'images/painsights-step-03-profile.webp', label: 'Patient profile', w: 1723, h: 1563, alt: 'PainSights Figma prototype: a sample patient profile with presenting condition, vital signs, health history, scan status and a report button' },
    { src: 'images/painsights-step-04-scan-ready.webp', label: 'Ready to scan', w: 1723, h: 1107, alt: 'PainSights Figma prototype: the scan screen before a scan, with a connected device, a start scan button and a 3D body model' },
    { src: 'images/painsights-step-05-scan-complete.webp', label: 'Scan complete', w: 1723, h: 1107, alt: 'PainSights Figma prototype: the scan screen after a scan, listing detected pain points with severity bars beside the body model' },
    { src: 'images/painsights-step-06-pain-map.webp', label: 'Pain map', w: 1530, h: 884, alt: 'PainSights Figma prototype, an earlier visualization: pain points plotted on a simple body figure next to the detected pain list' },
    { src: 'images/painsights-step-07-anatomy-view.webp', label: 'Anatomy view', w: 1530, h: 887, alt: 'PainSights Figma prototype, an earlier visualization: a full-body nervous system model on a dark stage next to the detected pain list' },
    { src: 'images/painsights-step-08-report.webp', label: 'Patient report', w: 1726, h: 3780, alt: 'PainSights Figma prototype: the full patient report with patient details, vitals, the neural pain assessment, AI clinical insights with a disclaimer, and medical history' },
    { src: 'images/painsights-step-09-sensor-map.webp', label: 'Sensor map', w: 1359, h: 947, alt: 'PainSights Figma prototype: the EEG sensor map showing active, warning and inactive electrodes, with a frequency spectrum chart' },
    { src: 'images/painsights-step-10-sensor-channels.webp', label: 'Sensor channels', w: 1551, h: 893, alt: 'PainSights Figma prototype: the device screen with connection details and signal quality for each EEG sensor channel' },
    { src: 'images/painsights-step-11-profile-scan-required.webp', label: 'Patient profile, scan required', w: 1722, h: 1591, alt: 'PainSights Figma prototype: the profile of the sample patient flagged in the queue, with presenting condition, vital signs, health history and a scan required warning with a scan button' },
    { src: 'images/painsights-step-12-report-flagged-patient.webp', label: 'Report for the flagged patient', w: 1726, h: 3780, alt: 'PainSights Figma prototype: the full report for the same sample patient, with vitals, the neural pain assessment, AI clinical insights with a disclaimer, and medical history' },
  ],

  // Clubly, the HCDE design project behind Eventully (Figma high fidelity). Club listings use UW student organizations as content.
  clubly: [
    { src: 'images/clubly-step-01-home.webp', label: 'Home', w: 1512, h: 2585, alt: 'Clubly Figma design: the home page with entry points to info sessions, the club directory and the survey, then open events and recommended clubs' },
    { src: 'images/clubly-step-02-directory.webp', label: 'Club directory', w: 1536, h: 2639, alt: 'Clubly Figma design: the explore clubs directory with interest filters, time and dues dropdowns, and club cards' },
    { src: 'images/clubly-step-03-survey-interests.webp', label: 'Survey: interests', w: 1512, h: 970, alt: 'Clubly Figma design: survey step 1 of 4, asking what you are interested in, with selectable interest chips' },
    { src: 'images/clubly-step-04-survey-goals.webp', label: 'Survey: goals', w: 1512, h: 970, alt: 'Clubly Figma design: survey step 2 of 4, asking about your goals with a checklist' },
    { src: 'images/clubly-step-05-survey-meeting.webp', label: 'Survey: meeting style', w: 1512, h: 970, alt: 'Clubly Figma design: survey step 4 of 4, asking for a meeting preference, with in-person only selected' },
    { src: 'images/clubly-step-06-matches.webp', label: 'Matches, explained', w: 1512, h: 1463, alt: 'Clubly Figma design: the match results, where each club shows a match score and a why this match box tied to survey answers' },
    { src: 'images/clubly-step-07-club-profile.webp', label: 'Club profile', w: 1512, h: 2216, alt: 'Clubly Figma design: a club profile with description, time commitment, entry, skill level and cost, upcoming events and an Instagram feed' },
    { src: 'images/clubly-step-08-calendar.webp', label: 'Info-session calendar', w: 1512, h: 1716, alt: 'Clubly Figma design: the info session calendar, a weekly grid of sessions with filters above it' },
    { src: 'images/clubly-step-09-info-session.webp', label: 'Info session', w: 1512, h: 1482, alt: 'Clubly Figma design: an info session detail page with date, time, location, what to expect and an add to calendar button' },
  ],

  // Superpowr homepage redesign concept (Figma high-fidelity prototype). A concept, not the shipped site;
  // its stats, quotes and names are placeholder content in the concept.
  'superpowr-concept': [
    { src: 'images/superpowr-concept-01-home.webp', label: 'Home, full page', w: 1440, h: 5273, alt: 'Superpowr redesign concept in Figma: the full homepage, dark with a lime accent, from hero to footer' },
    { src: 'images/superpowr-concept-02-home-hero.webp', label: 'Home hero', w: 1440, h: 856, alt: 'Superpowr redesign concept in Figma: the homepage hero, a bold headline over a photo with two calls to action' },
    { src: 'images/superpowr-concept-03-home-audiences.webp', label: 'Two audiences', w: 1440, h: 788, alt: 'Superpowr redesign concept in Figma: side by side panels for employers and for job seekers, each with its own call to action' },
    { src: 'images/superpowr-concept-04-home-process.webp', label: 'How it works', w: 1440, h: 632, alt: 'Superpowr redesign concept in Figma: the four step process, assess, fingerprint, match and thrive' },
    { src: 'images/superpowr-concept-05-home-final-cta.webp', label: 'Closing call to action', w: 1440, h: 635, alt: 'Superpowr redesign concept in Figma: the closing call to action with an email field' },
    { src: 'images/superpowr-concept-06-employers.webp', label: 'Employers page', w: 1440, h: 3926, alt: 'Superpowr redesign concept in Figma: the full employers page, from hero through the success fingerprint, pricing and questions' },
    { src: 'images/superpowr-concept-07-job-seekers.webp', label: 'Job seekers page', w: 1440, h: 3159, alt: 'Superpowr redesign concept in Figma: the full job seekers page, with what you will discover and a sample profile card' },
    { src: 'images/superpowr-concept-08-how-it-works.webp', label: 'How it works page', w: 1440, h: 3615, alt: 'Superpowr redesign concept in Figma: the full how it works page, covering the science, the loop and what the matching model weighs and never sees' },
    { src: 'images/superpowr-concept-09-waitlist.webp', label: 'Employer waitlist', w: 1440, h: 861, alt: 'Superpowr redesign concept in Figma: the employer waitlist page with a pitch on the left and a sign up form on the right' },
    { src: 'images/superpowr-concept-10-start-assessment.webp', label: 'Start the assessment', w: 1440, h: 875, alt: 'Superpowr redesign concept in Figma: the start assessment page introducing three short exercises' },
  ],

  // Eventully, captured from a local run of the real codebase (scripts/film/eventully/capture.mjs) with its
  // seeded directory of 1,231 UW organizations. "Alex" is a test student account made for the capture.
  eventully: [
    { src: 'images/eventully-step-01-landing.webp', label: 'Landing', w: 2880, h: 1800, alt: 'Eventully landing page: the headline find your people, run your club, with counts of 1231 clubs indexed, 18 categories and 15 live events' },
    { src: 'images/eventully-step-09-onboarding-ready.webp', label: 'Onboarding', w: 2880, h: 2480, alt: 'Eventully onboarding: Engineering/Tech, Arts/Creative and Professional Development selected, Computer Science as the major and a regular time commitment' },
    { src: 'images/eventully-step-10-matches.webp', label: 'Matches', w: 2880, h: 1800, alt: 'Eventully recommendations: 408 matches, each club card showing a match score and the reasons it matched, such as Connects with Computer Science' },
    { src: 'images/eventully-step-14-club-saved.webp', label: 'A club', w: 2880, h: 1800, alt: 'Eventully club page for Information Consulting Group after joining and saving it, with a confirmation and a You are a member badge' },
    { src: 'images/eventully-step-18-event-rsvpd.webp', label: 'RSVP', w: 2880, h: 2270, alt: 'Eventully event page for Hack Night: Build Something Silly after RSVPing, showing 1/80 going and a cancel RSVP button' },
    { src: 'images/eventully-step-20-directory-full.webp', label: 'The directory', w: 2880, h: 5722, alt: 'Eventully club directory, full page: 1231 clubs with category, status and sort filters above a grid of club cards' },
    { src: 'images/eventully-step-23-directory-search.webp', label: 'Filter and search', w: 2880, h: 1800, alt: 'Eventully club directory filtered to Arts/Creative and searched for design, narrowing the list to 21 clubs' },
    { src: 'images/eventully-step-24-dashboard.webp', label: 'Dashboard', w: 2880, h: 1800, alt: 'Eventully student dashboard: a greeting, joined clubs and RSVP counts, events you are going to and top matches' },
    { src: 'images/eventully-step-25-calendar.webp', label: 'Calendar', w: 2880, h: 1800, alt: 'Eventully weekly calendar of recurring public events, Monday to Sunday, with the RSVPed event highlighted' },
    { src: 'images/eventully-step-26-claim.webp', label: 'Claim a club', w: 2880, h: 1800, alt: 'Eventully officer verification form for claiming the Information Consulting Group listing, with a note about the requester role' },
    { src: 'images/eventully-step-28-admin-claims.webp', label: 'Admin review', w: 2880, h: 1800, alt: 'Eventully admin claims queue showing the pending claim with approve and reject buttons and an optional decision note' },
    { src: 'images/eventully-step-30-officer.webp', label: 'Officer dashboard', w: 2880, h: 1800, alt: 'Eventully officer dashboard for Information Consulting Group with the officer team, a co-officer invite and the club events table' },
    { src: 'images/eventully-step-31-club-edit.webp', label: 'Edit the listing', w: 2880, h: 1800, alt: 'Eventully listing editor with description, meeting time and place, dues, time commitment, website and Instagram fields' },
    { src: 'images/eventully-step-32-event-form.webp', label: 'Post an event', w: 2880, h: 1800, alt: 'Eventully post a new event form filled in for a welcome meeting on Thursday at 6:30 PM in HUB 214' },
    { src: 'images/eventully-step-36-attendees.webp', label: 'Attendee list', w: 2880, h: 1800, alt: 'Eventully attendee list for the welcome meeting, showing 1/40 going and the attendee row' },
    { src: 'images/eventully-step-37-messages.webp', label: 'Messages', w: 2880, h: 1800, alt: 'Eventully club messages: a thread for Information Consulting Group with an officer announcement about the welcome meeting' },
  ],
};
