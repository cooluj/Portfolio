import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Beat, CaseHeader, Decision, Evidence, Lead, NextCase, Note } from '../components/CaseShell';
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
      <p>Try both modes on this page.</p>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="button" className="ctl" aria-pressed={theme === 'dark'} onClick={pick('dark')}>Dark</button>
        <button type="button" className="ctl" aria-pressed={theme === 'light'} onClick={pick('light')}>Light</button>
      </div>
    </div>
  );
}

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

export default function Superpowr() {
  useHead('Superpowr.ai · Ujjawal Agrawal', 'The end-to-end redesign I led as Product Design & Development Intern, shipped as the production front-end with light and dark modes, worked to WCAG guidelines.');
  const [theme, switchTheme] = useCaseTheme();
  return (
    <article className="cs gutter">
      <CaseHeader
        slug="superpowr"
        lede="I led the end-to-end redesign of an AI career-discovery platform, from Figma to production code."
        meta={[
          { k: 'Role', v: 'Product Design & Development Intern' },
          { k: 'Team', v: 'Worked with leadership and engineering' },
          { k: 'Timeline', v: 'June to September 2026' },
          { k: 'Tools', v: 'Figma, React, TypeScript, Tailwind CSS' },
        ]}
      >
        <Figure
          src={img('superpowr-dark.webp')}
          w={1600}
          h={827}
          eager
          alt="The Superpowr landing page in dark mode: Hire the right people faster, with a fingerprint match card"
          caption="The redesigned homepage in dark mode, captured from the live site."
        />
      </CaseHeader>

      <Beat n={1} kicker="The problem" title="People got stuck in two places before they reached what the product does.">
        <div className="flowline">
          <div>
            <h3>01 · The front door</h3>
            <p>The landing page didn't explain the product, so nobody arrived with intent.</p>
          </div>
          <div>
            <h3>02 · The main room</h3>
            <p>People stalled in the testing flow, the one thing the product exists to do.</p>
          </div>
        </div>
      </Beat>

      <Beat n={2} kicker="How I approached it" title="I planned research to find the step where candidates give up, and why.">
        <Lead>
          The core question: at which step does the ten-minute assessment promise stop being believed? Around it, I
          owned the information architecture, user flows, wireframes, high-fidelity screens and motion concepts.
        </Lead>
        <div style={{ maxWidth: '42rem' }}>
          <Figure
            src={img('superpowr-research-plan-questions.webp')}
            w={730}
            h={352}
            alt="Objectives and four research questions from a Superpowr research plan titled Why candidates stop mid-battery"
            caption={<>From the research plan in my deliverables. It is a plan, not findings, and its content is marked illustrative.{' '}<a href={img('superpowr-research-plan-questions.webp')} {...ext} style={{ color: 'var(--fg)', textDecoration: 'underline', textUnderlineOffset: '4px', textDecorationColor: 'var(--faint)' }}>Open full size<span className="sr-only"> (opens in a new tab)</span></a></>}
          />
        </div>
      </Beat>

      <Beat n={3} kicker="The call" title="I fixed where people got stuck, not how it looked.">
        <Decision
          question="A visual refresh, or a rebuild of the flows?"
          options={[
            { name: 'A visual refresh', note: 'A new look, the same flows.' },
            { name: 'Rebuild the stuck points', note: 'Change the flows where people stopped.', chosen: true },
          ]}
          because="A new look wouldn't help anyone who couldn't get through the flow."
        />
      </Beat>

      <Beat n={4} kicker="The redesign" title="The landing page now explains the product before anyone signs up.">
        <Lead>
          I also rebuilt the testing flow so people could reach the end without hitting a wall. It sits behind an
          account, so there is no screenshot of it here.
        </Lead>
        <BeforeAfter
          label="Compare landing page"
          before={{ alt: 'The original Superpowr landing page', src: img('superpowr-landing-before.webp') }}
          after={{ alt: 'The rebuilt Superpowr landing page', src: img('superpowr-landing-after.webp') }}
          caption="The original homepage, supplied for comparison, and the redesigned production homepage."
        />
        <Note>
          I also explored a further homepage concept that separates the employer and job seeker journeys. It is a
          concept, not the shipped site.{' '}
          <a href="https://www.figma.com/design/dxNiYoSRwlY6UXc0Yl064c/Redesigns?node-id=38-1244" {...ext}>See the concept in Figma<span aria-hidden="true"> ↗</span><span className="sr-only"> (opens in a new tab)</span></a>
        </Note>
      </Beat>

      <Beat n={5} kicker="Outcome" title="I built the approved designs with engineering, and it's live at superpowr.ai.">
        <Lead>
          <p>
            I don't have conversion numbers to share, so the evidence is what shipped. I also shipped light and dark
            modes and worked to WCAG guidelines.{' '}
            <a href={SITE} {...ext}>Visit superpowr.ai<span aria-hidden="true"> ↗</span><span className="sr-only"> (opens in a new tab)</span></a>
          </p>
        </Lead>
        <Evidence
          items={[
            { kind: 'Self-reported', claim: 'Built 40+ production front-end components in React, TypeScript and Tailwind CSS.' },
            { kind: 'Self-reported', claim: 'Cut component duplication 35% through a reusable component system.' },
            { kind: 'Self-reported', claim: 'Shipped 15+ features through pull requests and code review.' },
          ]}
        />
        <ThemeSwitch theme={theme} switchTheme={switchTheme} />
      </Beat>

      <Beat n={6} kicker="What I learned" title="A redesign isn't about looking different. It's about making sense.">
        <Lead>
          Most of that work lived in flows, not pixels. Next, I'd measure where people stop at each step, so the next
          version is judged by who gets through.
        </Lead>
      </Beat>

      <NextCase slug="superpowr" />
    </article>
  );
}
