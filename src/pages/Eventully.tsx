import { AtAGlance, Beat, CaseHeader, Decision, Evidence, Insights, Lead, NextCase, Note, Reflection } from '../components/CaseShell';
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
        lede="Helping students find their community and stay involved."
        meta={[
          { k: 'Role', v: 'Founder, product designer and developer. Researched, designed and built it end to end.' },
          { k: 'Status', v: 'Previously deployed at eventully.org' },
          { k: 'Timeline', v: 'June 2024 to now' },
          { k: 'Built with', v: 'Flask and Tailwind CSS' },
        ]}
      >
        <Figure
          src={img('eventully-landing.webp')}
          w={1440}
          h={900}
          eager
          alt="Eventully landing page: Find Your People, Run Your Club, with a preview of a club recommendation and match score"
          caption="Product capture from a local run of the application code."
        />
      </CaseHeader>

      <AtAGlance
        items={[
          { k: 'Problem', v: 'UW has 1,231 student organizations. Students still struggled to find the ones that fit them, and the officers running clubs struggled with scheduling and coordination.' },
          { k: 'My role', v: 'Founder. I researched, designed, built and tested it end to end.' },
          {
            k: 'What I did',
            v: 'Researched with a student survey, about 30 student interviews and outreach to about 30 club officers. Designed guided discovery with an explainable matcher, then built it in Flask and Tailwind CSS, with tools for club officers.',
          },
          {
            k: 'Result',
            v: (
              <>
                In usability testing with 20+ students, students found clubs they wanted to attend within minutes.
                <small>Reach: served 2,000+ users, with RSVPs and discovery for 200+ events. Founder-reported.</small>
              </>
            ),
          },
        ]}
      />

      <Beat n={1} kicker="Context" title="When I got to UW, more choices did not mean better discovery.">
        <Lead>
          <p>I struggled to find a community. HuskyLink offered a directory of student organizations, but the number of options was overwhelming. I wanted clubs that fit my interests, my major and the time I had.</p>
          <p>Once I joined clubs, a second problem appeared: finding meeting times that worked for everyone and coordinating with teammates. I built Eventully to help students find their community and stay involved, which gave it two audiences: students looking for a club, and the officers who run one.</p>
        </Lead>
        <dl className="ev-needs">
          <div>
            <dt>Discovery</dt>
            <dd>Finding a club: an occasional need.</dd>
          </div>
          <div>
            <dt>Participation</dt>
            <dd>Staying involved: an ongoing one.</dd>
          </div>
        </dl>
      </Beat>

      <Beat n={2} kicker="Research" title="Interest alone was not enough to choose a club.">
        <Lead>
          <p>I started with a student survey on club satisfaction and discovery barriers, then interviewed about 30 students and reached out to about 30 club officers. Students felt overwhelmed by the directory. Leaders struggled with scheduling, attendance and coordination. Students also arrived at different starting points: some were still exploring, others already knew what fit their schedule.</p>
        </Lead>
        <dl className="ev-methods" aria-label="Research methods">
          <div><dt>Student survey</dt><dd>Discovery and satisfaction</dd></div>
          <div><dt>≈30 students</dt><dd>Interviews</dd></div>
          <div><dt>≈30 officers</dt><dd>Outreach</dd></div>
        </dl>
        <Insights
          items={[
            { label: '01 / Exploring', title: 'I don’t know where to start', detail: 'Guided preferences and categories make the first step easier.' },
            { label: '02 / Searching', title: 'I know what fits my schedule', detail: 'Time commitment, experience requirements and interests shape the shortlist.' },
            { label: '03 / Connected', title: 'I found my club through friends', detail: 'Personal networks surfaced opportunities the directory did not.' },
          ]}
        />
      </Beat>

      <Beat n={3} kicker="The call" title="Students start from two different places, so discovery starts from structure, not a blank prompt.">
        <Lead>To serve both starting points, I explored an AI-first search alongside structured discovery, and tested both approaches with students.</Lead>
        <Decision
          question="Should discovery start from a blank AI prompt, or from structure?"
          options={[
            { name: 'AI-first prompt', note: 'One open box. Students have to write a prompt before they have a clear idea of the organizations available.' },
            { name: 'Structured discovery', note: 'Categories and guided preferences give students who are still exploring a clearer place to start, with AI search kept as one path.', chosen: true },
          ]}
          because="A blank prompt assumes students can already describe what they want. Students still exploring needed a clearer place to start, so categories and guided preferences come first, and AI search stays as one path."
        />
        <Note>Method: comparative user testing, not a statistically controlled A/B experiment.</Note>
        <div className="ev-paths-wrap">
          <span className="ev-sub">Two paths into one directory</span>
          <div className="ev-paths" role="group" aria-label="Two discovery paths into a shared campus directory">
            <div className="ev-inputs">
              <div><span className="mono-label">Knows what they want</span><h3>Search and filter</h3><p>Keywords and categories.</p></div>
              <div><span className="mono-label">Still exploring</span><h3>Guided preferences</h3><p>Interests, major and commitment.</p></div>
            </div>
            <svg className="ev-connector" viewBox="0 0 80 240" preserveAspectRatio="none" aria-hidden="true"><path d="M0 55H36V185H0M36 120H80" /></svg>
            <div className="ev-destination"><span className="mono-label">Shared destination</span><h3>A shortlist worth exploring.</h3><p>One directory of 1,231 UW organizations, with clear reasons to explore a match.</p></div>
          </div>
        </div>
      </Beat>

      <Beat n={4} kicker="Design" title="Guided steps, and a reason behind every match.">
        <Lead>
          <p>Through Clubly, an HCDE design project on the same problem, I developed the information architecture and took the student experience from mid to high fidelity: a directory, a preference survey, match explanations, profiles and an information-session calendar.</p>
          <p>
            These prototypes explored the interaction model; the production build evolved separately.{' '}
            <Out href={FIGMA_HIFI}>High-fidelity designs</Out>{' · '}<Out href={FIGMA_PROTO}>Interactive prototype</Out>
          </p>
        </Lead>
        <div className="ev-protos">
          <Figure src={img('clubly-survey.webp')} w={1512} h={970}
            alt="Clubly high-fidelity preference survey asking how much time a student can commit, with a progress indicator and a save-and-finish-later option"
            caption="Breaking preferences into guided steps. Exported from the Clubly Figma prototype." />
          <Figure src={img('clubly-match.webp')} w={1184} h={415}
            alt="Clubly prototype recommendation card showing an illustrative 87 percent match and reasons related to interests and skill building"
            caption="Explaining why a recommendation fits. The score is prototype content, not a measured result." />
        </div>
      </Beat>

      <Beat n={5} kicker="Build" title="The matcher turns a student’s answers into a ranked shortlist, with reasons.">
        <Lead>
          <p>I built the application with Flask and Tailwind CSS, carrying the prototype’s idea of an explained match into working code. Onboarding captures interests, major and desired time commitment; the matcher ranks organizations against them and explains each recommendation.</p>
        </Lead>

        <figure className="ev-matcher">
          <figcaption>
            <span className="ev-sub">Inside the matcher</span>
            <h3>Three weighted signals.</h3>
          </figcaption>
          <div className="ev-weight-bar" role="img" aria-label="Maximum matching points: category alignment 55, major relevance 35, time-commitment fit 10"><span /><span /><span /></div>
          <dl className="ev-weights">
            <div><dt>55 <small>points</small></dt><dd>Category alignment</dd></div>
            <div><dt>35 <small>points, up to</small></dt><dd>Major-related keywords</dd></div>
            <div><dt>10 <small>points</small></dt><dd>Commitment keywords</dd></div>
          </dl>
          <p>Deterministic scoring, with human-readable reasons. Commitment is inferred from description keywords; the score is a ranking heuristic, not a probability of fit.</p>
          <Out href={MATCHER}>Inspect the matching code</Out>
        </figure>
      </Beat>

      <Beat n={6} kicker="Beyond discovery" title="Finding a club is only the beginning, so I built for the people who run clubs.">
        <Lead>
          <p>Discovery happens once; participation is ongoing. The officers I reached out to struggled with scheduling, attendance and coordination, so I designed the officer experience around maintaining club information and communicating opportunities.</p>
          <p>Students could save clubs, join organizations and discover events. Memberships, events, RSVPs and messaging took the product beyond a static directory.</p>
        </Lead>
        <div className="ev-system">
          <span className="ev-sub">Implemented architecture</span>
          <div className="ev-layer"><span>Interface</span><h3>Server-rendered Jinja templates</h3><p>Student discovery and officer management workflows.</p></div>
          <div className="ev-layer"><span>Application</span><h3>Flask blueprints</h3><p>Authentication, matching, clubs, events, messaging and claim review.</p></div>
          <div className="ev-layer"><span>Persistence</span><h3>SQLAlchemy + PostgreSQL</h3><p>Accounts, preferences, memberships and RSVPs persist across visits.</p></div>
        </div>
        <Insights
          items={[
            { label: 'Ownership', title: 'Claim, review, manage', detail: 'An admin approves a club claim before an officer can manage its listing.' },
            { label: 'Access', title: 'Permissions on the server', detail: 'Officer routes check management rights. Private events require membership.' },
            { label: 'Reliability', title: 'Handle the edge cases', detail: 'RSVP capacity limits and CSRF (form security) checks are enforced on the server, not only in the interface.' },
          ]}
        />
        <p className="ev-source"><Out href={CODE}>Explore the application and workflow tests</Out></p>
      </Beat>

      <Beat n={7} kicker="Outcome" title="It grew from a class prototype into a deployed product.">
        <Lead>
          <p>Eventully began as a class project to prototype software that would be useful to me: a preference survey, direct club search and a calendar of information sessions. Research and prototyping pushed it into a working application.</p>
          <p>The production build brought together the full directory, preference-based recommendations, keyword search, category filters, memberships, saved clubs, events, RSVPs, messaging and officer tools.</p>
        </Lead>
        <div className="cs-figs two">
          <Figure
            src={img('eventully-earlier.webp')}
            w={1440}
            h={900}
            alt="An earlier Eventully landing page in cream and gold: UW has 1,231 clubs, Eventully finds yours, with a three-step sample route explaining how clubs are scored"
            caption="An earlier full rebuild of the interface."
          />
          <Figure
            src={img('eventully-landing.webp')}
            w={1440}
            h={900}
            alt="The current Eventully landing page: Find Your People, Run Your Club, with an AI search preview and a club match score"
            caption="Production build: previously deployed at eventully.org."
          />
        </div>
      </Beat>

      <Beat n={8} kicker="Evidence" title="In testing, students stopped scrolling and started shortlisting.">
        <Lead>In usability testing with 20+ students, I observed how they looked for clubs in HuskyLink and in Eventully.</Lead>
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
            { kind: 'Observed in testing', claim: 'With HuskyLink, students struggled to narrow their choices and repeatedly scrolled through listings.' },
            { kind: 'Observed in testing', claim: 'With Eventully, students identified clubs they wanted to attend within minutes.' },
            { kind: 'Founder-reported', claim: 'Served 2,000+ users, with RSVPs and discovery for 200+ events, while it was deployed at eventully.org.' },
            { kind: 'Founder-reported', claim: 'Cut page load time 45% through query and asset optimization; the matcher ranks all 1,231 organizations in under 200 ms.' },
            { kind: 'Founder-reported', claim: <>53 automated tests, and role-based access across 3 user types with .edu-verified sign-up. <Out href={CODE}>See the code and tests</Out></> },
          ]}
        />
        <Note>Qualitative: these are usability observations, and no precise time savings or controlled effect size is claimed. Directory data: 1,231 UW organizations across 18 categories describes directory coverage, not active club accounts.</Note>
      </Beat>

      <Reflection>
        Give students a starting point, then let them choose their path. Building Eventully taught me to connect interaction decisions with the system behind them: a match can only explain itself if the matcher is built to. Next, I would measure discovery success and continued participation beyond the qualitative usability findings.
      </Reflection>

      <NextCase slug="eventully" />
    </article>
  );
}
