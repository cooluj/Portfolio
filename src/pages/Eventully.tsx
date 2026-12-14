import { Beat, CaseHeader, Decision, Evidence, Insights, Lead, NextCase, Note } from '../components/CaseShell';
import { useHead } from '../components/useHead';
import Figure from '../components/Figure';
import '../styles/eventully.css';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const CODE = 'https://github.com/cooluj/Eventully-Project/tree/3dd9465907fd303cacdb7e6a88d4377963e24ff3';
const MATCHER = 'https://github.com/cooluj/Eventully-Project/blob/3dd9465907fd303cacdb7e6a88d4377963e24ff3/matching.py';
const FIGMA_HIFI = 'https://www.figma.com/design/ZAqhUvfYxK0JKNhODPMkQF/Clubly-HiFi?node-id=0-1';
const FIGMA_PROTO = 'https://www.figma.com/make/HbQfLrArF57xX8HMzOx9vy/Clubly-Mid-Fidelity-Website-Prototype';

function Out({ href, children }: { href: string; children: string }) {
  return (
    <a className="ev-link" href={href} target="_blank" rel="noopener noreferrer">
      {children} <span aria-hidden="true">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export default function Eventully() {
  useHead('Eventully · Ujjawal Agrawal', 'A campus platform, previously deployed at eventully.org, for discovering and engaging with 1,231 UW student organizations across 18 categories, with personalized matching, events, and officer tools.');
  return (
    <article className="cs gutter eventully-case">
      <CaseHeader
        slug="eventully"
        lede="A campus platform I founded to help UW students find clubs that fit them, and help officers run them."
        meta={[
          { k: 'Role', v: 'Founder, product designer and developer: research, design, build and testing' },
          { k: 'Timeline', v: 'June 2024 to now' },
          { k: 'Tools', v: 'Figma, Flask, Tailwind CSS, PostgreSQL' },
          { k: 'Status', v: 'Previously deployed at eventully.org' },
        ]}
      >
        <Figure
          src={img('eventully-landing.webp')}
          w={1440}
          h={900}
          eager
          alt="Eventully landing page: Find Your People, Run Your Club, with a preview of a club recommendation and match score"
          caption="Captured from a local run of the application code."
        />
      </CaseHeader>

      <Beat n={1} kicker="The problem" title="UW has 1,231 student organizations, and I still couldn’t find one that fit me.">
        <Lead>
          <p>HuskyLink lists all of them, across 18 categories, but scrolling it was overwhelming. I wanted clubs that matched my interests, my major and the time I had.</p>
          <p>Once I joined clubs, the next problem was finding meeting times and coordinating. So Eventully has two audiences: students finding a club, and the officers running one.</p>
        </Lead>
        <dl className="ev-needs">
          <div>
            <dt>Students</dt>
            <dd>Find a club that fits</dd>
          </div>
          <div>
            <dt>Officers</dt>
            <dd>Run it week to week</dd>
          </div>
        </dl>
      </Beat>

      <Beat n={2} kicker="What I found" title="Interest alone didn’t pick a club, and students started from different places.">
        <Lead>I ran a student survey, interviewed about 30 students and reached out to about 30 club officers. Schedule and commitment mattered too.</Lead>
        <Insights
          items={[
            { label: 'Still exploring', title: 'I don’t know where to start', detail: 'They needed a guided first step.' },
            { label: 'Already searching', title: 'I know what fits my schedule', detail: 'They needed to narrow the list by what fits.' },
            { label: 'Club officers', title: 'Scheduling, attendance, coordination', detail: 'Where the officers I reached struggled.' },
          ]}
        />
      </Beat>

      <Beat n={3} kicker="Decision 1" title="I put structure first and kept AI search as one path.">
        <Lead>I tested an AI-first search box against structured discovery with students.</Lead>
        <Decision
          question="Should discovery start from a blank prompt, or from structure?"
          options={[
            { name: 'AI-first prompt', note: 'One open box. You have to describe what you want before you know what exists.' },
            { name: 'Structured discovery', note: 'Categories and guided preferences first, with AI search for students who already know.', chosen: true },
          ]}
          because="Students who were still exploring couldn’t describe what they wanted yet. They needed a place to start."
        />
        <Note>Comparative user testing, not a controlled A/B experiment.</Note>
      </Beat>

      <Beat n={4} kicker="Decision 2" title="Every match shows why it fits, so students can trust the shortlist.">
        <Lead>
          <p>The matcher scores every club on category (55 points), major (up to 35) and time commitment (10), and each card lists the reasons. I first worked out this flow in Clubly, an HCDE design project where I did the information architecture and the high-fidelity student screens.</p>
          <p>
            <Out href={FIGMA_HIFI}>High-fidelity designs</Out>{' · '}<Out href={FIGMA_PROTO}>Interactive prototype</Out>{' · '}<Out href={MATCHER}>Matching code</Out>
          </p>
        </Lead>
        <Figure
          src={img('eventully-step-10-matches.webp')}
          w={2880}
          h={1800}
          alt="Eventully recommendations: 408 matches, each club card showing a match score and the reasons it matched, such as Connects with Computer Science"
          caption="A score is a ranking heuristic, not a probability of fit. Commitment is read from description keywords."
        />
      </Beat>

      <Beat n={5} kicker="The solution" title="Finding a club happens once, so I also built for the officers who run one.">
        <Lead>
          <p>Students join clubs, save them and RSVP to events. Officers claim their club, an admin approves it, and then they edit the listing, post events, see who is coming and message members.</p>
          <p>Permissions and RSVP limits are checked on the server. <Out href={CODE}>Code and tests</Out></p>
        </Lead>
        <Figure
          src={img('eventully-step-30-officer.webp')}
          w={2880}
          h={1800}
          alt="Eventully officer dashboard for Information Consulting Group with the officer team, a co-officer invite and the club events table"
          caption="The officer dashboard, from a local run of the application code."
        />
      </Beat>

      <Beat n={6} kicker="Outcome" title="In testing, students found clubs they wanted to attend within minutes.">
        <Lead>I ran usability tests with 20+ students on HuskyLink and on Eventully.</Lead>
        <div className="ev-compare" role="group" aria-label="How students looked for clubs in each product">
          <div>
            <span className="mono-label">HuskyLink</span>
            <ol aria-label="HuskyLink flow"><li>Browse</li><li>Scroll</li><li>Repeat</li></ol>
          </div>
          <div className="is-ours">
            <span className="mono-label">Eventully</span>
            <ol aria-label="Eventully flow"><li>Preferences</li><li>Shortlist</li><li>Explore</li></ol>
          </div>
        </div>
        <Evidence
          items={[
            { kind: 'Founder-reported', claim: 'Served 2,000+ users, with RSVPs and discovery for 200+ events.' },
            { kind: 'Founder-reported', claim: 'Page load time cut 45% through query and asset optimization. All 1,231 organizations ranked in under 200 ms.' },
            { kind: 'Founder-reported', claim: '53 automated tests. Role-based access for 3 user types, with .edu-verified sign-up.' },
          ]}
        />
        <Note>Testing results are usability observations; no precise time saving is claimed.</Note>
      </Beat>

      <Beat n={7} kicker="What I learned" title="Give people a starting point, then let them choose their path.">
        <Lead>Next, I’d measure whether students who find a club keep showing up.</Lead>
      </Beat>

      <NextCase slug="eventully" />
    </article>
  );
}
