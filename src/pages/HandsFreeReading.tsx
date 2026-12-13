import { Link } from 'react-router-dom';
import { Block, CaseHeader, NextCase, Reflection } from '../components/CaseShell';
import Figure from '../components/Figure';
import { useHead } from '../components/useHead';
import '../styles/ebook.css';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const VIDEO = 'https://www.youtube.com/watch?v=32cEmziZfrg';

export default function HandsFreeReading() {
  useHead('Hands-free reading · Ujjawal Agrawal', 'A two-week Wizard of Oz prototype exploring voice and gesture controls for comfortable reading in bed. Tested with three participants.');
  return (
    <article className="cs gutter ebook-case">
      <CaseHeader slug="hands-free-reading" lede="Read comfortably. Leave your hands at rest."
        meta={[
          { k: 'Project', v: 'Team behavioral prototype · HCDE studio' },
          { k: 'Team', v: 'Veronique Gunawan, Kaitlyn Liu and Ujjawal Agrawal' },
          { k: 'Timeline', v: 'Two weeks' },
          { k: 'Method', v: 'Wizard of Oz · three participants' },
        ]} />

      <div className="ebook-cover rv">
        <Figure src={img('ebook-ceiling-projection.webp')} w={2048} h={1149} eager
          alt="An eBook library projected onto the ceiling in a darkened room"
          caption="The projected reading interface used in our behavioral prototype." />
        <a href={VIDEO} target="_blank" rel="noopener noreferrer" className="ebook-video-link">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="m10 8 6 4-6 4z" /></svg>
          Watch the prototype video
        </a>
      </div>

      <div className="ebook-summary rv" aria-label="Study at a glance">
        <div><strong>2</strong><span>weeks to prototype</span></div>
        <div><strong>3</strong><span>participants</span></div>
        <div><strong>2</strong><span>input modes</span></div>
      </div>

      <nav className="ebook-nav" aria-label="Case study sections">
        <a href="#section-01">The need</a><a href="#section-02">The controls</a><a href="#section-03">The prototype</a><a href="#section-04">What we learned</a><a href="#section-05">Next iteration</a>
      </nav>

      <Block n="01" title="Reading in bed should feel restful">
        <div className="prose">
          <p>This project was for people who like to read lying down. Holding a tablet or repeatedly reaching for a screen can interrupt that comfortable position. We explored a simple question: could someone lie back, keep their hands free, and still feel in control of a book?</p>
          <p>We set out to answer three things: did the controls feel intuitive (usability), did people want the experience (desirability), and did it make reading more comfortable?</p>
        </div>
      </Block>

      <Block n="02" title="Two inputs, two different jobs">
        <div className="ebook-modes">
          <div><span className="mono-label">Voice</span><h3>Book actions</h3><p>Open a book, create a bookmark, or close the app.</p><span className="ebook-mode-note">A deliberate command at a specific moment.</span></div>
          <div><span className="mono-label">Gesture</span><h3>Page navigation</h3><p>Turn pages and move through the reading content.</p><span className="ebook-mode-note">A physical motion that follows the reading flow.</span></div>
        </div>
        <div className="prose"><p>Each input got the job that matched how it is used: a motion for something that follows the reading, a spoken command for a deliberate action. That gave each input one clear purpose. The next question was whether people would find it comfortable, and want it.</p></div>
      </Block>

      <Block n="03" title="Test the behavior before building recognition">
        <div className="prose">
          <p>We used a Wizard of Oz setup, where a person secretly plays the part of the technology. A participant lay beneath the projected eBook interface and gave voice or gesture commands. A hidden teammate operated the iPad, simulating the system's response. A camera captured the session.</p>
          <p>This let us test the interaction without implementing voice or gesture recognition, so the two weeks could go into the three questions we set out to answer. Across the team we covered facilitation, operating the simulation, and documenting observations.</p>
        </div>
        <ol className="ebook-flow" aria-label="How the Wizard of Oz prototype worked">
          <li><span className="mono-label">Reader</span><h3>Speak or gesture</h3><p>Interact while lying down.</p></li>
          <li><span className="mono-label">Hidden teammate</span><h3>Operate the iPad</h3><p>Simulate recognition and response.</p></li>
          <li><span className="mono-label">Projection</span><h3>See the book respond</h3><p>Continue reading on the ceiling.</p></li>
        </ol>
        <div className="ebook-setup">
          <Figure src={img('ebook-control-setup.webp')} w={1087} h={618}
            alt="The prototype control setup with a projector, laptop and iPad on a table"
            caption="Behind the experience: the projector, laptop and remotely operated iPad." />
          <Figure src={img('ebook-reading-environment.webp')} w={472} h={848}
            alt="A pillow on the floor beneath the ceiling projection, with the projector on a nearby table"
            caption="The simulated in-bed reading environment." />
        </div>
        <div className="ebook-video">
          <iframe src="https://www.youtube-nocookie.com/embed/32cEmziZfrg" title="Hands-free reading: Wizard of Oz behavioral prototype video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
        <a className="ebook-read-link" href={VIDEO} target="_blank" rel="noopener noreferrer">Open the video on YouTube</a>
      </Block>

      <Block n="04" title="Comfort was promising. Interest was mixed.">
        <p className="ebook-evidence">What the three questions turned up, from three exploratory participant sessions. Recognition was simulated, so the study shows how the controls felt, not how well voice or gesture recognition would work, and it was not designed to assess accessibility needs.</p>
        <div className="ebook-findings">
          <div><span className="mono-label">Usability</span><h3>Gestures felt intuitive</h3><p>Participants understood the page-turning motion. Voice commands required more experimentation and clearer instructions.</p></div>
          <div><span className="mono-label">Desirability</span><h3>Comfort did not guarantee adoption</h3><p>The hands-free concept felt comfortable, but some participants preferred holding a tablet. Interest in using it varied.</p></div>
          <div><span className="mono-label">Practicality</span><h3>The hardware mattered too</h3><p>Ceiling projection raised questions about the real setup. Participants also suggested a single-page view and a clearer command structure.</p></div>
        </div>
        <div className="ebook-quotes">
          <figure><blockquote>“I like the flipping pages.”</blockquote><figcaption><a href={`${VIDEO}&t=72`} target="_blank" rel="noopener noreferrer">Participant feedback · 1:12</a></figcaption></figure>
          <figure><blockquote>“It’s not for me.”</blockquote><figcaption><a href={`${VIDEO}&t=64`} target="_blank" rel="noopener noreferrer">A participant who preferred using a tablet · 1:04</a></figcaption></figure>
        </div>
      </Block>

      <Block n="05" title="Make the next iteration easier to understand">
        <div className="prose"><p>The study pointed to changes in guidance, feedback and hardware. These are proposed next steps; they would need another round of testing.</p></div>
        <div className="ebook-table-wrap">
          <table className="ebook-iterations">
            <thead><tr><th scope="col">What the study surfaced</th><th scope="col">Proposed design response</th></tr></thead>
            <tbody>
              <tr><td>Voice commands required experimentation.</td><td>Provide onboarding with clear command examples.</td></tr>
              <tr><td>Users needed to know whether an input was recognized.</td><td>Add visual and audio system feedback.</td></tr>
              <tr><td>The gesture set, which included clapping, needed refinement.</td><td>Explore a downward swipe in place of clapping.</td></tr>
              <tr><td>Projection introduced practical concerns.</td><td>Test a single-page view and alternative hardware arrangements.</td></tr>
            </tbody>
          </table>
        </div>
      </Block>

      <Reflection>A convincing simulation can expose the right questions before the technology exists. Here participants understood the page-turn gesture, and still one said it was not for them: comfort did not guarantee adoption. This project taught me to test comfort, desirability and feedback alongside the interaction itself.</Reflection>
      <p className="ebook-original"><a href="https://ujjawal-agrawal-portfolio.figma.site/#hands-free-ebook-project" target="_blank" rel="noopener noreferrer">Original project page</a><Link to="/#work">All projects</Link></p>
      <NextCase slug="hands-free-reading" />
    </article>
  );
}
