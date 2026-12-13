import { Block, CaseHeader, NextCase, Reflection } from '../components/CaseShell';
import { useHead } from '../components/useHead';
import CountUp from '../components/CountUp';
import Figure from '../components/Figure';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;

const STATS: { n: number; label: string }[] = [
  { n: 1231, label: 'registered organizations' },
  { n: 18, label: 'categories indexed' },
  { n: 20, label: 'students in usability testing (20+)' },
];

function InsightGrid({ items }: { items: { label: string; title: string; detail: string }[] }) {
  return <div className="grid gap-4 md:grid-cols-3" style={{ margin: '2rem 0' }}>
    {items.map(item => <div key={item.label} className="border border-line rounded-md p-5">
      <span className="mono-label" style={{ color: 'var(--ember)' }}>{item.label}</span>
      <h3 className="mt-3 text-xl leading-snug">{item.title}</h3>
      <p className="mt-3 leading-relaxed">{item.detail}</p>
    </div>)}
  </div>;
}

export default function Eventully() {
  useHead('Eventully · Ujjawal Agrawal', 'A campus platform for discovering and engaging with 1,231 UW student organizations across 18 categories, with personalized matching, events, and officer tools.');
  return (
    <article className="cs gutter">
      <CaseHeader
        slug="eventully"
        lede="Helping students find their community and stay involved."
        meta={[
          { k: 'Role', v: 'Founder, product designer and developer. Designed and built end to end.' },
          { k: 'Status', v: 'Previously deployed at eventully.org' },
          { k: 'Timeline', v: 'June 2024 to now' },
          { k: 'Built with', v: 'Flask and Tailwind CSS' },
        ]}
      />

      <div className="rv" style={{ marginTop: '3rem' }}>
        <Figure
          src={img('eventully-landing.webp')}
          w={1440}
          h={900}
          eager
          alt="Eventully landing page: Find Your People, Run Your Club, with a preview of a club recommendation and match score"
          caption="An archived capture of the production product."
        />
      </div>

      <div className="stats rv">
        <ul className="stats-grid" aria-label="Eventully by the numbers">
          {STATS.map((s) => (
            <li className="stat" key={s.label}>
              <span className="stat-tick" aria-hidden="true" />
              <span className="stat-n"><CountUp value={s.n} duration={1200} /></span>
              <span className="stat-l mono-label">{s.label}</span>
            </li>
          ))}
        </ul>
        <span className="stats-src mono-label">The directory contained 1,231 UW organizations across 18 categories. Helped hundreds of students discover campus organizations they might otherwise have overlooked (founder-reported).</span>
      </div>

      <Block n="01" title="More choices did not mean better discovery">
        <div className="prose">
          <p>When I arrived at UW, I struggled to find a community. HuskyLink offered a directory of student organizations, but the number of options was overwhelming. I wanted to find clubs that fit my interests, major, and available time.</p>
          <p>After joining clubs, I encountered another problem: finding meeting times that worked for everyone and coordinating with teammates. Discovery was an occasional need; participation was an ongoing one.</p>
          <p>I created Eventully to help students find their community and stay involved.</p>
        </div>
      </Block>

      <Block n="02" title="Interest alone was not enough">
        <div className="prose">
          <p>I began with a student survey about club satisfaction and discovery barriers, followed by interviews with approximately 30 students and outreach to approximately 30 club officers. Students described feeling overwhelmed by the directory, while leaders struggled with scheduling, attendance, and coordination.</p>
          <p>Eventully began as a class project to prototype software that would be useful to me. My initial student experience offered a preference survey, direct club search, and a calendar of upcoming information sessions. Research and prototyping encouraged me to develop the idea into a working application.</p>
        </div>
        <InsightGrid items={[{label:"01 / Exploring",title:"I don’t know where to start",detail:"Guided preferences and categories make the first step easier."},{label:"02 / Searching",title:"I know what fits my schedule",detail:"Time commitment, experience requirements and interests shape the shortlist."},{label:"03 / Connected",title:"I found my club through friends",detail:"Personal networks helped students discover opportunities the directory did not surface."}]} />
      </Block>

      <Block n="03" title="Different students needed different starting points">
        <div className="prose">
          <p>I explored an AI-first search alongside structured discovery. A blank prompt offers flexibility, but assumes students know how to describe what they want. For students still exploring, categories and guided preferences provide a clearer starting point.</p>
        </div>
        <div className="cs-figs">
          <figure className="cs-fig">
            <div className="v1-mock" role="img" aria-label="A single empty search box reading Ask for a club, and nothing else on the page">
              <div className="v1-mock-bar"><i /><i /><i />Eventully, version one</div>
              <div className="v1-mock-body">
                <div className="v1-mock-input">Ask for a club...</div>
                <span className="v1-mock-hint">No categories. No examples. No list.</span>
              </div>
            </div>
            <figcaption>Retrospective illustration of an explored concept; this was not part of the production interface.</figcaption>
          </figure>
        </div>
        <div className="prose">
          <p>
            I tested both approaches with users. The feedback helped me understand the limits of asking students to generate a natural-language prompt before they had a clear idea of the available organizations. I treated this as comparative user testing, not a statistically controlled A/B experiment.
          </p>
          <p>
            The takeaway was not that AI was inherently wrong; it was that discovery needed a lower-friction starting point and clearer structure.
          </p>
        </div>
      </Block>

      <Block n="04" title="Turning research into a usable interface">
        <div className="prose">
          <p>Through Clubly, an HCDE design project exploring the same problem, I developed the information architecture and refined the student experience from mid- to high-fidelity. The prototypes explored a directory, preference survey, match explanations, profiles, and an information-session calendar.</p>
          <p>These are design explorations, not production screenshots.</p>
          <p><a href="https://www.figma.com/design/ZAqhUvfYxK0JKNhODPMkQF/Clubly-HiFi?node-id=0-1" target="_blank" rel="noopener noreferrer">High-fidelity designs ↗</a>{' · '}<a href="https://www.figma.com/make/HbQfLrArF57xX8HMzOx9vy/Clubly-Mid-Fidelity-Website-Prototype" target="_blank" rel="noopener noreferrer">Interactive prototype ↗</a></p>
        </div>
      </Block>

      <Block n="05" title="A good match is more than a keyword">
        <div className="prose">
          <p>I built the application with Flask and Tailwind CSS. Structured onboarding captures interests, major, and desired time commitment. The matching system ranks organizations against those preferences and explains the recommendations. Keyword search and category filters provide a more direct path for students who know what they want.</p>
          <p>Both paths use the same directory, allowing students to move between guided discovery and direct browsing without committing to a single interaction model.</p>
        </div>

        <InsightGrid items={[{label:"Input",title:"5 hours per week",detail:"A student specifies interests, major and preferred commitment."},{label:"Trade-off",title:"8-hour club",detail:"A higher commitment reduces fit, but strong interest alignment can compensate."},{label:"Output",title:"Ranked recommendations",detail:"Show relevant organizations and explain why they match. Illustrative example, not a measured score."}]} />
        <div className="paths" role="group" aria-label="Two discovery paths into the Eventully directory">
          <ol className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-center">
            <li className="border border-line rounded-md p-4">
              <span className="mono-label">Knows what they want</span>
              <p className="mt-2 text-lg leading-snug">Choose filters</p>
            </li>
            <li aria-hidden="true" className="hidden md:block font-mono text-faint">&rarr;</li>
            <li className="border border-line rounded-md p-4">
              <span className="mono-label">Gets to</span>
              <p className="mt-2 text-lg leading-snug">Relevant organizations</p>
            </li>
            <li className="border border-line rounded-md p-4">
              <span className="mono-label">Still exploring</span>
              <p className="mt-2 text-lg leading-snug">Choose interests and preferences</p>
            </li>
            <li aria-hidden="true" className="hidden md:block font-mono text-faint">&rarr;</li>
            <li className="border border-line rounded-md p-4">
              <span className="mono-label">Gets to</span>
              <p className="mt-2 text-lg leading-snug">Relevant organizations</p>
            </li>
          </ol>
          <div className="mt-4 rounded-md p-4" style={{ border: '1px solid var(--ember)' }}>
            <span className="mono-label" style={{ color: 'var(--fg)' }}>Shared destination</span>
            <p className="mt-2 text-lg leading-snug">
              One campus directory, with keyword search, category filters, and interpretable preference-based recommendations.
            </p>
          </div>
        </div>

        <div className="cs-figs">
          <Figure
            src={img('eventully-directory.webp')}
            w={1440}
            h={900}
            alt="Eventully club directory listing 1,231 clubs, with category, status and sort filters above the results"
            caption="The searchable directory, with category, status, and sort controls."
          />
        </div>
      </Block>

      <Block n="06" title="Discovery was only the beginning">
        <div className="prose">
          <p>Finding a club is only the beginning. I designed the officer experience around maintaining club information and communicating opportunities, while students could save clubs, join organizations, and discover events.</p>
          <p>Scheduling and coordination motivated this broader direction. Memberships, events, RSVPs, and messaging extended the product beyond a static directory.</p>
        </div>
        <InsightGrid items={[{label:"Discover",title:"Find your fit",detail:"Explore recommendations or search directly."},{label:"Connect",title:"Take the next step",detail:"Save organizations and discover upcoming information sessions."},{label:"Participate",title:"Stay involved",detail:"Memberships, events, RSVPs and messaging support ongoing engagement."}]} />
      </Block>

      <Block n="07" title="From endless scrolling to meaningful matches">
        <div className="prose"><p>In usability testing with 20+ students, I observed students identify clubs they wanted to attend within minutes using Eventully. With HuskyLink, students struggled to narrow their choices and repeatedly scrolled through listings.</p></div>
        <InsightGrid items={[{label:"HuskyLink",title:"Browse → scroll → repeat",detail:"Students had to sift through listings to assess fit."},{label:"Eventully",title:"Preferences → shortlist → explore",detail:"Students identified organizations they wanted to attend within minutes."},{label:"Evidence",title:"20+ students",detail:"Qualitative usability observations; no precise time savings or controlled effect size claimed."}]} />
      </Block>

      <Block n="08" title="From class prototype to deployed product">
        <div className="cs-figs two" style={{ marginTop: 0, marginBottom: '2.5rem' }}>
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
            alt="The current Eventully landing page: Find Your People, Run Your Club, with an AI search preview and a club match score"
            caption="Production build: previously deployed at eventully.org."
          />
        </div>
        <div className="prose">
          <p>
            The production build brought together <strong>1,231 UW student organizations across 18 categories</strong>, preference-based recommendations, keyword search, category filters, memberships, saved clubs, events, RSVPs, messaging, and officer tools. The product was previously deployed at eventully.org; that hosted instance is currently offline.
          </p>
          <p>
            The platform reached hundreds of students, according to my recollection. The organization count describes directory coverage, not active club accounts.
          </p>
        </div>
      </Block>

      <Reflection>
        Building Eventully taught me to choose interactions based on the user's needs rather than the novelty of the technology. Guided preferences help students who are exploring, while direct search and filters preserve control for students with a specific goal. My next step would be to measure discovery success and ongoing participation systematically, building on the qualitative usability findings.
      </Reflection>

      <NextCase slug="eventully" />
    </article>
  );
}
