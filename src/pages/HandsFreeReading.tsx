import { Beat, CaseHeader, Decision, Lead, NextCase, Note } from '../components/CaseShell';
import Figure from '../components/Figure';
import { useHead } from '../components/useHead';
import '../styles/ebook.css';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const VIDEO = 'https://www.youtube.com/watch?v=32cEmziZfrg';

export default function HandsFreeReading() {
  useHead('Hands-free reading · Ujjawal Agrawal', 'A two-week Wizard of Oz prototype exploring voice and gesture controls for comfortable reading in bed. Tested with three participants.');
  return (
    <article className="cs gutter ebook-case">
      <CaseHeader slug="hands-free-reading" lede="A team study: could people read in bed with voice and gestures, hands at rest?"
        meta={[
          { k: 'Team', v: 'Veronique Gunawan, Kaitlyn Liu and me' },
          { k: 'Timeline', v: 'Two weeks, HCDE studio' },
          { k: 'Method', v: 'Wizard of Oz, three participants' },
        ]}>
        <Figure src={img('ebook-ceiling-projection.webp')} w={2048} h={1149} eager
          alt="An eBook library projected onto the ceiling in a darkened room"
          caption="The reading interface, projected onto the ceiling for our prototype." />
      </CaseHeader>

      <Beat n={1} kicker="The problem" title="Reading in bed means holding a tablet or reaching for it, and that breaks the comfort.">
        <Lead>
          So we asked: could someone lie back, keep their hands free, and still feel in control of the book?
        </Lead>
      </Beat>

      <Beat n={2} kicker="How we approached it" title="We faked the technology so the two weeks went into testing the experience.">
        <Decision
          question="Build voice and gesture recognition, or simulate it?"
          options={[
            { name: 'Build recognition', note: 'The effort goes into making the input work.' },
            { name: 'Wizard of Oz', note: 'The reader speaks or gestures, and a hidden teammate on an iPad makes the book respond.', chosen: true },
          ]}
          because="We were testing whether the controls felt easy, comfortable and wanted. None of that needs working recognition."
        />
        <Figure src={img('ebook-control-setup.webp')} w={1087} h={618}
          alt="The prototype control setup with a projector, laptop and iPad on a table"
          caption="The hidden teammate’s side: projector, laptop and iPad." />
      </Beat>

      <Beat n={3} kicker="The call" title="We gave each input one job: gestures turn pages, voice handles the book.">
        <Lead>
          A page turn follows the flow of reading, so it suits a motion. Book actions are deliberate moments, so they
          suit a spoken command.
        </Lead>
        <div className="ebook-modes">
          <div><span className="mono-label">Gesture</span><h3>Turn pages</h3></div>
          <div><span className="mono-label">Voice</span><h3>Open a book, bookmark, close the app</h3></div>
        </div>
      </Beat>

      <Beat n={4} kicker="Outcome" title="The page-turn gesture clicked. But comfort didn’t mean people wanted it.">
        <Lead>
          Lying back felt comfortable, but interest varied. Some participants preferred holding a tablet.
        </Lead>
        <div className="ebook-quotes">
          <figure><blockquote>“I like the flipping pages.”</blockquote><figcaption><a href={`${VIDEO}&t=72`} target="_blank" rel="noopener noreferrer">Participant · video at 1:12</a></figcaption></figure>
          <figure><blockquote>“It’s not for me.”</blockquote><figcaption><a href={`${VIDEO}&t=64`} target="_blank" rel="noopener noreferrer">Another participant · video at 1:04</a></figcaption></figure>
        </div>
        <div className="ebook-video">
          <iframe src="https://www.youtube-nocookie.com/embed/32cEmziZfrg" title="Hands-free reading: Wizard of Oz behavioral prototype video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
        <Note>Three exploratory sessions with simulated recognition: this shows how the controls felt, not how well recognition would work. It did not assess accessibility needs.</Note>
      </Beat>

      <Beat n={5} kicker="What we’d change" title="Next we’d teach the commands, confirm every input, and rethink the hardware.">
        <Lead>These are proposals, not yet tested.</Lead>
        <div className="ebook-table-wrap">
          <table className="ebook-iterations">
            <thead><tr><th scope="col">What we saw</th><th scope="col">What we’d change</th></tr></thead>
            <tbody>
              <tr><td>Voice commands took trial and error.</td><td>Onboarding with example commands.</td></tr>
              <tr><td>People couldn’t tell if an input registered.</td><td>Visual and audio feedback.</td></tr>
              <tr><td>Clapping, in the gesture set, needed work.</td><td>Try a downward swipe instead.</td></tr>
              <tr><td>The ceiling projector raised setup questions.</td><td>Test a single-page view and other hardware.</td></tr>
            </tbody>
          </table>
        </div>
      </Beat>

      <Beat n={6} kicker="What I learned" title="An interaction can work and still not be wanted. Now I test both.">
        <Lead>
          A simple simulation showed us that in two weeks, before any recognition was built.
        </Lead>
      </Beat>

      <NextCase slug="hands-free-reading" />
    </article>
  );
}
