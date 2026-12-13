import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Block, CaseHeader, Evidence, NextCase, Reflection } from '../components/CaseShell';
import { useHead } from '../components/useHead';
import Figure from '../components/Figure';
import { prefersReducedMotion } from '../components/useReveal';
import BeforeAfter from '../visuals/BeforeAfter';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const SITE = 'https://superpowr.ai';

type Theme = 'dark' | 'light';
const KEY = 'ua-superpowr-theme';

const applyMode = (t: Theme) => {
  const root = document.documentElement;
  if (t === 'light') root.dataset.mode = 'light';
  else delete root.dataset.mode;
};

/** Light and dark were shipped modes on Superpowr, so this page lets you switch it too. */
function useCaseTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  useEffect(() => {
    applyMode(theme);
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* storage blocked */
    }
  }, [theme]);
  // Leaving the case study returns the rest of the site to its dark reskin.
  useEffect(() => () => void delete document.documentElement.dataset.mode, []);

  // Circular wipe from the clicked button via the View Transitions API; instant when unsupported or reduced motion.
  const switchTheme = useCallback(
    (t: Theme, x: number, y: number) => {
      if (t === theme) return;
      if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
        setTheme(t);
        return;
      }
      const root = document.documentElement;
      root.style.setProperty('--vt-x', `${Math.round(x)}px`);
      root.style.setProperty('--vt-y', `${Math.round(y)}px`);
      root.dataset.wipe = '';
      const done = () => {
        delete root.dataset.wipe;
        root.style.removeProperty('--vt-x');
        root.style.removeProperty('--vt-y');
      };
      const vt = document.startViewTransition(() => {
        applyMode(t);
        flushSync(() => setTheme(t));
      });
      vt.finished.then(done, done);
    },
    [theme],
  );
  return [theme, switchTheme] as const;
}

function ThemeSwitch({ theme, switchTheme }: { theme: Theme; switchTheme: (t: Theme, x: number, y: number) => void }) {
  const pick = (t: Theme) => (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    switchTheme(t, r.left + r.width / 2, r.top + r.height / 2);
  };
  return (
    <div className="theme-dock rv" role="group" aria-label="Page color mode">
      <p>
        This page has both modes too. Switch it and read the rest in either.
      </p>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="button" className="ctl" aria-pressed={theme === 'dark'} onClick={pick('dark')}>Dark</button>
        <button type="button" className="ctl" aria-pressed={theme === 'light'} onClick={pick('light')}>Light</button>
      </div>
      <span className="mono-label theme-note">Both modes shipped to production at Superpowr.ai.</span>
    </div>
  );
}

export default function Superpowr() {
  useHead('Superpowr.ai · Ujjawal Agrawal', 'The end-to-end redesign I led as Product Design & Development Intern, shipped as the production front-end with light and dark modes, worked to WCAG guidelines.');
  const [theme, switchTheme] = useCaseTheme();
  return (
    <article className="cs gutter">
      <CaseHeader
        slug="superpowr"
        lede="Real capability underneath, and people couldn't get to it."
        meta={[
          { k: 'Role', v: 'Product Design & Development Intern' },
          { k: 'Time', v: 'June to September 2026' },
          { k: 'Status', v: <>Shipped to production at <a href={SITE} target="_blank" rel="noopener noreferrer">superpowr.ai</a></> },
        ]}
      />

      <ThemeSwitch theme={theme} switchTheme={switchTheme} />

      <Block n="01" title="The problem">
        <div className="prose">
          <p>
            The product had real capability underneath, but people couldn't get to it. Users stalled in the testing
            flow, the core thing the product exists to do, and the landing page didn't explain the product well
            enough for anyone to arrive with intent.
          </p>
        </div>
        <div className="flowline">
          <div>
            <h3>Drop-off 01 · The front door</h3>
            <p>The landing page didn't explain the product, so nobody arrived with intent.</p>
          </div>
          <div>
            <h3>Drop-off 02 · The main room</h3>
            <p>Users stalled in the testing flow, the one thing the product exists to do.</p>
          </div>
        </div>
      </Block>

      <Block n="02" title="The approach">
        <div className="prose">
          <p>
            Rather than a visual refresh, I rebuilt the experience around <strong>where people were actually getting
            stuck</strong>.
          </p>
          <p>
            The old testing flow was the main room people stalled in: the one thing the product exists to do, and
            the flow they could not get through. I rebuilt it around the points where people got stuck, so a user
            could reach the end without hitting a wall, and rebuilt the landing page so the product's value was
            clear before anyone signed up. The old flow is not publicly archived and the new one needs an account,
            so there is no side-by-side of it here.
          </p>
          <p>
            I owned the information architecture, user flows, wireframes and high-fidelity interfaces, plus the
            motion concepts for a scroll-driven product experience. My deliverables include a research plan built
            around one question: at which step does the ten-minute assessment promise stop being believed?
          </p>
          <p>
            I worked directly alongside the engineering team through implementation. Not handing off mockups, but
            building with them until it shipped.
          </p>
        </div>
        <BeforeAfter
          label="Compare landing page"
          before={{ alt: 'The original Superpowr landing page', src: img('superpowr-landing-before.webp') }}
          after={{ alt: 'The rebuilt Superpowr landing page', src: img('superpowr-landing-after.webp') }}
          caption="Original homepage supplied for comparison, alongside the redesigned production homepage."
        />
        <div className="cs-figs">
          <div style={{ maxWidth: '46rem' }}>
            <Figure
              src={img('superpowr-research-plan-questions.webp')}
              w={730}
              h={352}
              alt="Objectives and four research questions from a Superpowr research plan titled Why candidates stop mid-battery"
              caption={<>Objectives and research questions from the research plan in my deliverables file. The plan marks its content as illustrative, not live data, so its participant counts and timeline are left out.{' '}<a href={img('superpowr-research-plan-questions.webp')} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--fg)', textDecoration: 'underline', textUnderlineOffset: '4px', textDecorationColor: 'var(--faint)' }}>Open full size<span className="sr-only"> (opens in a new tab)</span></a></>}
            />
          </div>
        </div>
      </Block>

      <Block n="03" title="Design artifacts">
        <div className="prose">
          <p>
            I also developed a high-fidelity homepage redesign concept to explore how the product could
            communicate its talent-matching proposition, distinguish the employer and candidate journeys,
            and make the assessment process easier to understand. This is a design exploration; it is not
            presented as a pixel-for-pixel capture of the production site.
          </p>
          <p>
            <a href="https://www.figma.com/design/dxNiYoSRwlY6UXc0Yl064c/Redesigns?node-id=38-1244" target="_blank" rel="noopener noreferrer">Explore the high-fidelity redesign concept ↗</a>
          </p>
        </div>
        <div className="cs-figs">
          <Figure
            src={img('superpowr-concept-03-home-audiences.webp')}
            w={1440}
            h={788}
            alt="Superpowr redesign concept in Figma: side by side panels for employers and for job seekers, each with its own call to action"
            caption="From the Figma redesign concept: the employer and job seeker journeys, side by side. Concept content, not the shipped site."
          />
        </div>
      </Block>

      <Block n="04" title="Modes and access">
        <div className="prose">
          <p>
            Alongside that I shipped light and dark modes, and worked to WCAG accessibility guidelines so
            interactive elements were <strong>reachable and usable, not just present</strong>.
          </p>
        </div>
        <div className="cs-figs">
          <Figure
            src={img('superpowr-dark.webp')}
            alt="The Superpowr landing page in dark mode: Hire the right people faster, with a fingerprint match card"
            caption="Dark mode, captured from the live site. Switch this page to see both."
          />
        </div>
      </Block>

      <Block n="05" title="The outcome">
        <div className="prose">
          <p>
            The redesign shipped to production and is live at{' '}
            <a href={SITE} target="_blank" rel="noopener noreferrer">superpowr.ai</a>. A product people use, not a
            Figma file.
          </p>
          <p>
            No conversion or lift numbers are published here. What shipped is the evidence: the rebuilt testing
            flow and landing page are the production site today. The redesigned homepage and the dark mode screen
            above are captured from the live product; the original homepage was supplied for comparison, and the
            research plan excerpt is from my deliverables file.
          </p>
        </div>
        <Evidence
          items={[
            { kind: 'Self-reported', claim: 'Built 40+ production front-end components in React, TypeScript and Tailwind CSS.' },
            { kind: 'Self-reported', claim: 'Cut component duplication 35% through a reusable component system.' },
            { kind: 'Self-reported', claim: 'Shipped 15+ features through pull requests and code review.' },
          ]}
        />
      </Block>

      <Reflection>
        The temptation with a redesign is to make it look different. The work that mattered was making it{' '}
        make sense, and most of that lived in flows, not pixels.
      </Reflection>

      <NextCase slug="superpowr" />
    </article>
  );
}
