import { Beat, CaseHeader, Decision, Lead, NextCase, Note } from '../components/CaseShell';
import { useHead } from '../components/useHead';
import Figure from '../components/Figure';
import BodyMap from '../visuals/BodyMap';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const DEVPOST = 'https://devpost.com/software/painsights';
const PROTOTYPE = 'https://www.figma.com/proto/3qsWtlluXq8KKnCkaAjHPk/PainSights?node-id=0-1';

function Out({ href, children }: { href: string; children: string }) {
  return (
    <a className="ctl" href={href} target="_blank" rel="noopener noreferrer">
      {children} <span aria-hidden="true">↗</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export default function PainSights() {
  useHead('PainSights · Ujjawal Agrawal', 'A speculative clinical dashboard concept from FigBuild 2026: a hi-fi prototype built with a team of three, imagining how clinicians might see pain in patients who cannot report it. The sensing technology is unvalidated.');
  return (
    <article className="cs gutter">
      <CaseHeader
        slug="painsights"
        lede="A speculative clinical dashboard that shows doctors where a patient hurts, even when the patient cannot say."
        meta={[
          { k: 'Role', v: 'Designed the clinical dashboard and built the hi-fi Figma prototype' },
          { k: 'Team', v: 'Ian Simmons, Aryan Taywade and me' },
          { k: 'Timeline', v: 'March 2026, at FigBuild, Figma’s student design-a-thon' },
          { k: 'Tools', v: 'Figma, Figma Make, Onshape, Blender' },
        ]}
      >
        <BodyMap />
      </CaseHeader>

      <Beat n={1} kicker="The problem" title="Pain is self-reported, so patients who cannot talk cannot tell a doctor what hurts.">
        <Lead>
          <p>Think of an unconscious trauma patient, someone sedated in the ICU, a young child, or someone facing a language barrier. Doctors fall back on heart rate, blood pressure or delayed imaging, so hidden injuries get missed when time matters.</p>
          <p>Our question: how might we help doctors see pain in patients who cannot tell them?</p>
        </Lead>
      </Beat>

      <Beat n={2} kicker="How we approached it" title="We imagined a sensor that reads pain, so pain becomes data a doctor can see.">
        <Lead>FigBuild asked for speculative design around senses we cannot see. We assumed a near-future EEG, a brain-activity sensor, and 3D printed a mock headset for the patient to wear.</Lead>
        <div className="cs-figs">
          <Figure
            src={img('painsights-eeg.webp')}
            w={660}
            h={650}
            alt="The 3D-printed mock EEG headset the team built for the PainSights demo"
            caption="The mock headset, modeled in Onshape and Blender."
          />
        </div>
      </Beat>

      <Beat n={3} kicker="Decision 1" title="We designed the screens for the doctor, not for the patient wearing the sensor.">
        <Decision
          question="Who gets the interface?"
          options={[
            { name: 'The patient', note: 'A screen for the person wearing the sensor.' },
            { name: 'The clinician', note: 'The patient only wears the sensor. The doctor gets the screens.', chosen: true },
          ]}
          because="These patients cannot give input, so the screens belong with the person who acts on the reading."
        />
      </Beat>

      <Beat n={4} kicker="Decision 2" title="We showed pain as color on the body, so a doctor reads it at a glance.">
        <Decision
          question="How should a doctor see the reading?"
          options={[
            { name: 'Dots on an outline', note: 'An earlier version: pain points pinned to a simple figure.' },
            { name: 'Nervous system model', note: 'An earlier version: detailed anatomy, with the pain only listed beside it.' },
            { name: 'Severity on a body model', note: 'Pain glows where it is, colored by how bad it is.', chosen: true },
          ]}
          because="Nobody has to parse “sharp” or a number out of ten."
        />
      </Beat>

      <Beat n={5} kicker="The solution" title="The dashboard answers two questions: where does it hurt, and who do I see first?">
        <Lead>A doctor goes from the patient queue to a profile, runs a scan, reads the pain map, then opens a mock AI report.</Lead>
        <div className="cs-figs two">
          <Figure
            src={img('painsights-scan.webp')}
            alt="PainSights patient profile after a scan: a body model with pain glowing at the head, right shoulder and upper chest, and a list of detected pain points rated critical and moderate"
            caption="After a scan: pain points on the body, ranked by severity."
          />
          <Figure
            src={img('painsights-queue.webp')}
            alt="PainSights patient queue: patient cards tagged comatose, sedated, intubated and pediatric, each with detected pain or a scan-required warning, filterable by urgency"
            caption="The queue flags patients who cannot communicate for a scan."
          />
        </div>
        <Note>Patients and readings in the prototype are placeholders.</Note>
      </Beat>

      <Beat n={6} kicker="Outcome" title="I presented it at FigBuild as a clickable prototype, and it’s on Devpost.">
        <Lead>It is a concept, not a product: the sensing is unproven, and the AI report is a mock meant to support a doctor’s judgment, not replace it.</Lead>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.5rem' }}>
          <Out href={PROTOTYPE}>Open the Figma prototype</Out>
          <Out href={DEVPOST}>Devpost submission</Out>
        </div>
        <div className="cs-figs">
          <div style={{ maxWidth: '22rem' }}>
            <Figure
              src={img('painsights-team.webp')}
              alt="Ujjawal Agrawal, Aryan Taywade and Ian Simmons holding a Figma pennant in a photo-booth print at FigBuild 2026"
              caption="Our team at FigBuild 2026."
            />
          </div>
        </div>
      </Beat>

      <Beat n={7} kicker="What I learned" title="Speculative tech is easy to make magical for the person wearing it.">
        <Lead>The unmet need was the clinician on the other side of the room.</Lead>
      </Beat>

      <NextCase slug="painsights" />
    </article>
  );
}
