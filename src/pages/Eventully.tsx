import { useRef, useState, type CSSProperties } from 'react';
import { AtAGlance, Beat, Builds, CaseHeader, Decision, Evidence, FigureStrip, Insights, NextCase, Pair, Reflection, Rows, Scene, Tag, Tour } from '../components/CaseShell';
import Figure, { Caption } from '../components/Figure';
import FilmPlayer from '../components/FilmPlayer';
import Walkthrough from '../components/Walkthrough';
import { useBuild } from '../components/Presenter';
import { useHead } from '../components/useHead';
import { films, loops, stills } from '../data/films';
import '../styles/eventully.css';

const BASE = import.meta.env.BASE_URL;
const img = (name: string) => `${BASE}images/${name}`;
const CODE = 'https://github.com/cooluj/Eventully-Project/tree/3dd9465907fd303cacdb7e6a88d4377963e24ff3';
const MATCHER = 'https://github.com/cooluj/Eventully-Project/blob/3dd9465907fd303cacdb7e6a88d4377963e24ff3/matching.py';
const FIGMA_HIFI = 'https://www.figma.com/design/ZAqhUvfYxK0JKNhODPMkQF/Clubly-HiFi?node-id=0-1';
const FIGMA_PROTO = 'https://www.figma.com/make/HbQfLrArF57xX8HMzOx9vy/Clubly-Mid-Fidelity-Website-Prototype';

const still = (set: string, file: string) => {
  const s = stills[set].find((x) => x.src.endsWith(file));
  if (!s) throw new Error(`missing still ${file}`);
  return s;
};

function Out({ href, children }: { href: string; children: string }) {
  return (
    <a className="ev-link" href={href} target="_blank" rel="noopener noreferrer">
      {children} <span aria-hidden="true">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/* ---------- 03, the signature: two ways to narrow 1,231 ---------- */
const PATHS = [
  { label: 'Directory', count: 1231, share: 100, shown: '100%', still: still('eventully', 'step-20-directory-full.webp') },
  { label: 'Guided preferences, one test profile', count: 408, share: 33.1, shown: '33.1%', still: still('eventully', 'step-10-matches.webp') },
  { label: 'Search and filter, Arts/Creative + “design”', count: 21, share: 1.7, shown: '1.7%', still: still('eventully', 'step-23-directory-search.webp'), mark: true },
];

function Narrow() {
  const list = useRef<HTMLOListElement>(null);
  const built = useBuild(list);
  const [pick, setPick] = useState(0);
  const at = built ?? pick;
  return (
    <div className="wt narrow">
      <ol ref={list} className="wt-steps builds narrow-bars" aria-label="Organizations left on each path">
        {PATHS.map((p, i) => (
          <li key={p.label} className={`wt-step narrow-bar${i === at ? ' is-on' : ''}${p.mark ? ' is-mark' : ''}`} data-build="">
            <button type="button" aria-pressed={i === at} onClick={() => setPick(i)}>
              <span className="nb-top">
                <span className="nb-label">{p.label}</span>
                <span className="nb-count">{p.count.toLocaleString('en-US')}</span>
              </span>
              <span className="nb-track" aria-hidden="true">
                <i style={{ '--w': p.share / 100 } as CSSProperties} />
              </span>
              <span className="nb-share">
                {p.shown} of the directory<span className="sr-only">. Show the screen.</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="wt-side">
        <div className="wt-stage fig-media" aria-hidden="true">
          {PATHS.map((p, i) => (
            <img
              key={p.still.src}
              className={`${i === at ? 'is-on' : ''}${i < at ? ' is-past' : ''}`}
              src={`${BASE}${p.still.src}`}
              alt=""
              width={p.still.w}
              height={p.still.h}
              loading="lazy"
              decoding="async"
            />
          ))}
        </div>
        <Caption as="p" tag="LOCAL RUN">
          Counts from a local run with a seeded directory and a test account; they show the two paths, not a measured effect.
        </Caption>
      </div>
    </div>
  );
}

/* ---------- 05: the matcher's three weighted signals ---------- */
function Matcher() {
  return (
    <figure className="fig fig-figure matcher">
      <p className="matcher-h">Inside the matcher · maximum points</p>
      <div className="mx-bar" role="img" aria-label="Maximum matching points: category alignment 55, major-related keywords up to 35, commitment keywords 10">
        <span />
        <span />
        <span />
      </div>
      <dl className="mx-w">
        <div>
          <dt>55</dt>
          <dd>Category alignment</dd>
        </div>
        <div>
          <dt>35</dt>
          <dd>Major-related keywords, up to</dd>
        </div>
        <div>
          <dt>10</dt>
          <dd>Commitment keywords</dd>
        </div>
      </dl>
      <figcaption className="fig-cap">
        Deterministic scoring with human-readable reasons. Commitment is inferred from description keywords; the score is a ranking heuristic, not a probability of fit.{' '}
        <Out href={MATCHER}>Inspect the matching code</Out>
      </figcaption>
    </figure>
  );
}

export default function Eventully() {
  useHead('Eventully · Ujjawal Agrawal', 'A campus platform for discovering and engaging with 1,231 UW student organizations across 18 categories, with personalized matching, events, and officer tools.');
  return (
    <article className="cs gutter eventully-case" data-case="eventully">
      <CaseHeader
        slug="eventully"
        lede="Helping students find their community and stay involved."
        meta={[
          { k: 'Role', v: 'Founder, product designer and developer' },
          { k: 'Timeline', v: 'June 2024 to now' },
          { k: 'Built with', v: 'Flask and Tailwind CSS' },
          { k: 'Status', v: 'Previously deployed at eventully.org' },
        ]}
      >
        <FilmPlayer film={loops.eventully} loop tag="LOCAL RUN" caption="The recommendations page: each match score with the reasons behind it." />
      </CaseHeader>

      <AtAGlance
        figures={[
          { value: 1231, unit: 'UW organizations' },
          { value: 2000, suffix: '+', unit: 'Users served' },
          { value: 200, suffix: '+', unit: 'Events' },
          { value: 20, suffix: '+', unit: 'Students in testing' },
        ]}
        note="The 1,231 organizations across 18 categories describe directory coverage, not active club accounts. Users and events are founder-reported."
        items={[
          { k: 'Problem', v: 'UW has 1,231 student organizations. Students still struggled to find the ones that fit them.' },
          { k: 'My role', v: 'Founder. I designed, built and tested it end to end.' },
          { k: 'What I did', v: 'A survey, about 30 student interviews and about 30 club officers. Then guided discovery with an explainable matcher, built in Flask and Tailwind CSS.' },
          {
            k: 'Result',
            v: 'In testing with 20+ students, students found clubs they wanted to attend within minutes. Eventully has served 2,000+ users and 200+ events.',
            tag: ['Observed in testing', 'Founder-reported'],
          },
        ]}
      />

      <Tour film={films.eventully} tag="LOCAL RUN" caption="Recorded from a local run of the Eventully codebase with its seeded directory of 1,231 UW organizations." />

      <Beat n={1} kicker="Context">
        <Scene
          title="When I got to UW, more choices did not mean better discovery."
          lead="I struggled to find a community. HuskyLink offered a directory of student organizations, but the options were overwhelming. Once I joined clubs, a second problem appeared: finding meeting times and coordinating with teammates."
        >
          <Pair favor={1} label="Two needs">
            <>
              <span className="pair-k">Discovery</span>
              <p className="pair-t">An occasional need.</p>
            </>
            <>
              <span className="pair-k">Participation</span>
              <p className="pair-t">An ongoing one.</p>
            </>
          </Pair>
        </Scene>
      </Beat>

      <Beat n={2} kicker="Research">
        <Scene
          title="Interest alone was not enough to choose a club."
          lead="A student survey, about 30 student interviews and about 30 club officers. Students felt overwhelmed by the directory. Leaders struggled with scheduling and coordination."
        >
          <Insights
            items={[
              { label: '01 · Exploring', title: 'I don’t know where to start', detail: 'Guided preferences and categories make the first step easier.' },
              { label: '02 · Searching', title: 'I know what fits my schedule', detail: 'Time commitment, experience and interests shape the shortlist.' },
              { label: '03 · Connected', title: 'I found my club through friends', detail: 'Personal networks surfaced what the directory did not.' },
            ]}
          />
        </Scene>
      </Beat>

      <Beat n={3} kicker="The call">
        <Scene layout="component" span="full">
          <Decision
            question="Should discovery start from a blank AI prompt, or from structure?"
            options={[
              { name: 'AI-first prompt', note: 'One open box. Students have to write a prompt before they know which organizations exist.' },
              { name: 'Structured discovery', note: 'Categories and guided preferences give students who are still exploring a place to start. AI search stays as one path.', chosen: true },
            ]}
            because="A blank prompt assumes students can already describe what they want. Students still exploring needed a clearer place to start."
            note="Method: comparative user testing, not a statistically controlled A/B experiment."
          />
        </Scene>
        <Scene
          layout="walk"
          title="Two ways to narrow 1,231."
          lead="Testing showed two kinds of student. Those who know what they want search and filter. Those still exploring answer a few questions and get a ranked shortlist."
        >
          <Narrow />
        </Scene>
      </Beat>

      <Beat n={4} kicker="Design">
        <Scene
          layout="walk"
          title="Guided steps, and a reason behind every match."
          lead={
            <>
              <p>Through Clubly, an HCDE design project on the same problem, I developed the information architecture and took the student experience from mid to high fidelity.</p>
              <p>
                <Out href={FIGMA_HIFI}>High-fidelity designs</Out>
                {' · '}
                <Out href={FIGMA_PROTO}>Interactive prototype</Out>
              </p>
            </>
          }
        >
          <Walkthrough
            label="The Clubly preference survey and its results"
            tag="FIGMA PROTOTYPE"
            caption="Clubly in Figma. These prototypes explored the interaction model; the production build evolved separately."
            steps={[
              { still: still('clubly', 'step-03-survey-interests.webp'), title: 'Survey: interests', body: 'Step 1 of 4 asks what you are interested in, as chips to tap instead of a prompt to write.' },
              { still: still('clubly', 'step-04-survey-goals.webp'), title: 'Survey: goals', body: 'Step 2 asks about your goals with a short checklist.' },
              { still: still('clubly', 'step-05-survey-meeting.webp'), title: 'Survey: meeting style', body: 'Step 4 asks how you prefer to meet; here, in person only.' },
              { still: still('clubly', 'step-06-matches.webp'), title: 'Matches, explained', body: 'Each club shows a match score and a Why this match box tied to survey answers. The score is prototype content, not a measured result.' },
              { still: still('clubly', 'step-08-calendar.webp'), title: 'Info-session calendar', body: 'Info sessions sit on a weekly grid, with filters above it.' },
            ]}
          />
        </Scene>
      </Beat>

      <Beat n={5} kicker="Build">
        <Scene
          layout="split"
          title="Every recommendation explains its score."
          lead="I built the application with Flask and Tailwind CSS. Onboarding captures interests, major and time commitment; the matcher ranks every organization against them and explains each recommendation."
        >
          <Builds>
            <Matcher />
            <Figure
              src={img('eventully-step-09-onboarding-ready.webp')}
              w={2880}
              h={2480}
              crop
              tag="LOCAL RUN"
              alt={still('eventully', 'step-09-onboarding-ready.webp').alt}
              caption="Onboarding asks for the three signals the matcher weighs: interests, major and time commitment."
            />
          </Builds>
        </Scene>
        <Scene layout="statement" span="full" title="Underneath, it is a real, tested application.">
          <FigureStrip
            items={[
              { value: 53, unit: 'Automated tests' },
              { value: 3, unit: 'User types, role-based access' },
              { value: '<200', suffix: ' ms', unit: 'To rank all 1,231' },
              { value: 45, suffix: '%', unit: 'Less page load time' },
            ]}
            note={
              <>
                <Tag kind="Founder-reported" /> Load time was cut through query and asset optimization. Sign-up is .edu-verified.{' '}
                <span data-present-hide="">
                  <Out href={CODE}>Explore the application and workflow tests</Out>
                </span>
              </>
            }
          />
          <Rows
            title="Implemented architecture"
            rows={[
              { k: 'Interface', v: 'Server-rendered Jinja templates', d: <span data-present-hide="">Student discovery and officer management workflows.</span> },
              { k: 'Application', v: 'Flask blueprints', d: <span data-present-hide="">Authentication, matching, clubs, events, messaging and claim review.</span> },
              { k: 'Persistence', v: 'SQLAlchemy and PostgreSQL', d: <span data-present-hide="">Accounts, preferences, memberships and RSVPs persist across visits.</span> },
            ]}
          />
        </Scene>
      </Beat>

      <Beat n={6} kicker="Beyond discovery">
        <Scene
          layout="walk"
          title="Finding a club is only the start. Officers needed tools too."
          lead="Memberships, events, RSVPs and messaging took the product beyond a static directory. An admin approves a club claim before an officer can manage its listing."
        >
          <Walkthrough
            label="From a student joining a club to an officer running it"
            tag="LOCAL RUN"
            caption="A test student account and a test officer claim, on a local run of the codebase."
            steps={[
              { still: still('eventully', 'step-14-club-saved.webp'), title: 'Join a club', body: 'Join and save a club. The page confirms it and shows a You are a member badge.' },
              { still: still('eventully', 'step-18-event-rsvpd.webp'), title: 'RSVP', body: 'RSVP to an event and the count updates. Capacity and CSRF checks are enforced on the server, not only in the interface.' },
              { still: still('eventully', 'step-26-claim.webp'), title: 'Claim a club', body: 'An officer asks to manage a listing through a verification form.' },
              { still: still('eventully', 'step-28-admin-claims.webp'), title: 'Admin review', body: 'An admin approves or rejects the claim, with an optional note, before the officer can manage the listing.' },
              { still: still('eventully', 'step-30-officer.webp'), title: 'Officer dashboard', body: 'Approved officers see their team, invite a co-officer and manage events. Officer routes check management rights on the server.' },
              { still: still('eventully', 'step-37-messages.webp'), title: 'Messages', body: 'Officers post announcements to a club thread, like this one about the welcome meeting.' },
            ]}
          />
        </Scene>
      </Beat>

      <Beat n={7} kicker="Evidence">
        <Scene
          span="full"
          title="In testing, students stopped scrolling and started shortlisting."
          lead="In usability testing with 20+ students, I watched how they looked for clubs in HuskyLink and in Eventully."
        >
          <Builds>
            <Pair favor={1} label="How students looked for clubs in each product">
              <>
                <span className="pair-k">HuskyLink</span>
                <ol className="pair-flow" aria-label="HuskyLink flow">
                  <li>Browse</li>
                  <li>Scroll</li>
                  <li>Repeat</li>
                </ol>
              </>
              <>
                <span className="pair-k">Eventully</span>
                <ol className="pair-flow" aria-label="Eventully flow">
                  <li>Preferences</li>
                  <li>Shortlist</li>
                  <li>Explore</li>
                </ol>
              </>
            </Pair>
            <div>
              <Evidence
                legend
                items={[
                  { kind: 'Observed in testing', claim: 'With HuskyLink, students struggled to narrow their choices and repeatedly scrolled through listings.' },
                  { kind: 'Observed in testing', claim: 'With Eventully, students identified clubs they wanted to attend within minutes.' },
                  { kind: 'Founder-reported', claim: 'Eventully has served 2,000+ users, with RSVPs and discovery for 200+ events.' },
                ]}
              />
              <p className="beat-note ev-qual">Qualitative: these are usability observations, and no precise time savings or controlled effect size is claimed.</p>
            </div>
          </Builds>
        </Scene>
      </Beat>

      <Beat n={8} kicker="Outcome">
        <Scene span="full" title="It grew from a class prototype into a deployed product." lead="It began as a class project. Research and prototyping pushed it into a working application.">
          <Pair favor={1}>
            <Figure
              src={img('eventully-earlier.webp')}
              w={1440}
              h={900}
              alt="An earlier Eventully landing page in cream and gold: UW has 1231 clubs, Eventully finds yours, with a three-step sample route explaining how clubs are scored"
              caption="Earlier: the first full rebuild, July 2026."
            />
            <Figure
              src={img('eventully-landing.webp')}
              w={1440}
              h={900}
              tag="LOCAL RUN"
              alt="The current Eventully landing page: Find Your People, Run Your Club, with an AI search preview and a club match score"
              caption="Production build, previously deployed at eventully.org."
            />
          </Pair>
        </Scene>
      </Beat>

      <Reflection>
        Give students a starting point, then let them choose their path. Next, I would measure discovery success and continued participation beyond the qualitative usability findings.
      </Reflection>

      <NextCase slug="eventully" />
    </article>
  );
}
