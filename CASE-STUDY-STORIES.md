# Case study stories

Your five case studies as stories you can tell out loud. Each one has the arc in order, a 30-second version, a 2-minute version that goes start to finish, and likely interview questions with honest answers.

Everything here comes from your resume, the case pages and the facts you confirmed. Where an answer depends on something only you know, it says so. Fill those in before an interview, then read the 2-minute version out loud a few times until it sounds like you.

## Questions only you can answer

Answering these makes the stories stronger. Nothing on the site changes until you do.

- **Hands-free reading:** what was your role on the three-person team? Which HCDE course and quarter? How many participants preferred holding a tablet?
- **Superpowr.ai:** how did you know people stalled (data, feedback, your own testing)? Was any of the research plan run with candidates? Is the assessment about ten minutes or 20?
- **Eventully:** why are the matcher weights 55 / 35 / 10? How does Clubly relate to the class project, and who was on it? Are the insight quotes verbatim? Did the "connected through friends" mindset shape a feature?
- **PainSights:** did the FigBuild team run interviews or synthesis? Which alternatives to the body map did you explore?
- **ArtisanCrafts:** what did the competitive analysis find? Do mobile frames exist?
- **Lab copy:** may the hero voices say past tense for Eventully and "built with engineering" for Superpowr?

## Eventully

### The arc

1. Hook: UW has 1,231 student organizations, and I still could not find one that fit me.
2. Problem: the directory (HuskyLink) was overwhelming to browse; once in a club, scheduling and coordination were the next problem. Discovery is occasional, participation is ongoing.
3. For whom: two audiences, students looking for a club and the officers who run one.
4. My role: founder; I researched, designed, built and tested it end to end (Flask, Tailwind CSS), June 2024 onward.
5. Constraints: a huge directory (1,231 orgs, 18 categories) with uneven listing data; time commitment had to be inferred from description keywords; comparative testing, not a controlled experiment.
6. Process: student survey, about 30 student interviews, outreach to about 30 club officers; finding: interest alone does not pick a club, and students arrive at different starting points (still exploring vs already know what fits).
7. Key decision 1: structured discovery first, AI search kept as one path, because a blank prompt assumes students can already describe what they want; tested both with students.
8. Key decision 2: explain every match; designed in the Clubly HCDE prototypes, then built as a deterministic matcher (category 55, major up to 35, commitment 10) so each score traces back to the student's answers.
9. Key decision 3: go beyond a directory and build for officers (claim and admin review, events, RSVPs, messaging), because officers struggled with scheduling, attendance and coordination.
10. Outcome: grew from a class prototype into a deployed product with directory, recommendations, search, filters, memberships, events, RSVPs, messaging and officer tools; previously deployed at eventully.org.
11. Evidence: 20+ student usability tests, HuskyLink browse-scroll-repeat vs Eventully preferences-shortlist-explore, clubs found within minutes; founder-reported 2,000+ users, 200+ events, 45% faster page loads, ranking in under 200 ms, 53 automated tests, 3 user types with .edu sign-up.
12. Reflection: give a starting point, then let people choose; connect interaction decisions to the system behind them; next, measure discovery success and continued participation.

### 30 seconds

Eventully is a campus platform I founded in June 2024. UW has 1,231 student organizations, but when I arrived I could not find ones that fit me, and club officers struggled to coordinate. I surveyed students, interviewed about 30 and reached out to about 30 officers. Students started from two different places, so I built structured discovery with an explainable matcher, plus officer tools, in Flask and Tailwind. In testing with 20+ students, they found clubs they wanted within minutes.

### 2 minutes

Eventully started with my own problem. When I got to UW, there were 1,231 student organizations on HuskyLink, and I still could not find one that fit my interests, my major and the time I had. Then, once I joined clubs, I hit a second problem: finding meeting times and coordinating with teammates. So Eventully had two audiences from the start, students looking for a club and the officers who run one.

I'm the founder, and I researched, designed, built and tested it myself. I started with a student survey, then interviewed about 30 students and reached out to about 30 club officers. Two things came out of it. Interest alone was not enough to choose a club; schedule and commitment mattered too. And students start from different places: some are still exploring, others already know what fits.

That shaped the big call. I tested an AI-first search box against structured discovery with students. A blank prompt assumes you can already describe what you want; students who were still exploring needed a clearer place to start. So categories and guided preferences come first, and AI search stays as one path.

I worked out the interaction model in Clubly, an HCDE design project on the same problem, where I did the information architecture and took the student experience to high fidelity. Then I built the real product in Flask and Tailwind CSS. Onboarding asks for interests, major and time commitment, and a matcher scores every organization on category, major and commitment, and shows the reasons behind each score.

Because officers told me scheduling and coordination were their pain, I built for them too: claiming a club with admin review, events, RSVPs and messaging.

In usability testing with over 20 students, HuskyLink meant browse, scroll, repeat. With Eventully they found clubs they wanted to attend within minutes. While it was deployed at eventully.org it served over 2,000 users and more than 200 events.

What I took away: give people a starting point, then let them choose. Next I would measure discovery and whether students keep showing up.

### Likely questions

**What exactly was your role? Did you work alone?**

I'm the founder. I ran the research, designed it, built it in Flask and Tailwind CSS, and tested it with students. The early interaction design came out of Clubly, an HCDE design project on the same problem, where I did the information architecture and took the student experience from mid to high fidelity. Who else was on that project and what they did is something I would need to state precisely (open: Clubly team and course).

**Why didn't you go AI-first? Everyone is building chat search.**

I tested an AI-first prompt against structured discovery with students. A blank prompt assumes you can already describe what you want; students who were still exploring needed a clearer place to start. So categories and guided preferences come first, and AI search is kept as one path for people who know what they are after. That was comparative user testing, not a controlled A/B experiment.

**How does the matching work, and how did you pick the weights?**

It is deterministic. Category alignment is worth 55 points, major-related keywords up to 35, and commitment keywords 10, and every card shows the reasons. Commitment is inferred from description keywords, so the score is a ranking heuristic, not a probability of fit. Why exactly 55, 35 and 10 is something I have to answer from my own notes; it is not written up on the site yet.

**What evidence do you have that it worked?**

Two kinds. Observed: in usability testing with 20+ students, with HuskyLink they kept scrolling and struggled to narrow down; with Eventully they found clubs they wanted to attend within minutes. Founder-reported: while it was deployed it served 2,000+ users with RSVPs and discovery for 200+ events, I cut page load time 45% through query and asset optimization, and the matcher ranks all 1,231 organizations in under 200 ms. I do not claim a precise time saving or controlled effect size.

**Why build officer tools? Wasn't the problem discovery?**

Discovery happens once; staying involved is ongoing. In my outreach, officers struggled with scheduling, attendance and coordination. So officers can claim their club (an admin approves it first), edit the listing, post events and see RSVPs, and message members. Permissions are checked on the server, and private events require membership.

**Is Eventully live? Is it still going?**

It was previously deployed at eventully.org and it is not live right now; the footage on my site comes from running the codebase locally. Whether I am still actively developing it while it is offline is something I would answer directly (open question).

**How did you make sure it was reliable as a solo builder?**

There are 53 automated tests, role-based access across 3 user types with .edu-verified sign-up, and checks like RSVP capacity and CSRF enforced on the server rather than just the interface. The code and workflow tests are linked from the case study.

**What would you do differently or next?**

I would measure discovery success and continued participation, not just the qualitative usability findings: do students who find a club through Eventully keep showing up? A more specific 'what I would change' depends on my own experience running it (open question).

### Open for you

- Is Clubly the class project Eventully began as, or a separate HCDE project on the same problem? Which course and quarter, and who else was on the Clubly team? What exactly was your part?
- Why 55 / 35 / 10 for category, major and commitment? Did you tune the split after testing, or was it a first judgment call?
- Where does AI search live in the shipped product (the landing preview, the directory, both), and what did students do with it in the comparative test?
- The three research cards ('I don't know where to start', 'I know what fits my schedule', 'I found my club through friends'): are these verbatim quotes or composite mindsets? Did anything in the product respond to the 'through friends' finding?
- The student survey: roughly how many responses, and what was the main finding you can quote?
- The 20+ usability sessions: what tasks did students do, and how did you judge 'within minutes'?
- How were the founder-reported numbers measured (2,000+ users, 200+ events, 45% faster page loads, under 200 ms ranking): which analytics or tool, and what was the 45% baseline?
- Open question from CLAUDE.md: is 'Earlier: the first full rebuild, July 2026' the right month for the cream-and-gold rebuild?
- Open question from CLAUDE.md: is the work still ongoing while the public site is offline (a free Render service named eventully still runs at eventully.onrender.com)? Why did eventully.org go offline, and is it coming back?
- Open question from CLAUDE.md: may the lab hero voices in src/lab/copy.ts use past tense for Eventully (see the proposal)?
- What would you do differently if you started Eventully again? A concrete answer would make the reflection stronger than 'measure more'.

## Superpowr.ai

### The arc

1. Hook: an AI career-discovery platform with real capability underneath that people could not get to.
2. Problem: what Superpowr.ai is (an AI-powered career-discovery web platform), and the two places people got stuck. The front door was a landing page that didn't explain the product. The main room was the testing flow, the one thing the product exists to do.
3. For whom: people taking the assessment in the testing flow (the research plan calls them candidates), and the employers the live homepage speaks to ('Hire the right people faster').
4. His role, in one line: Product Design & Development Intern, June to September 2026. He led the redesign end to end, designing it and building it, and owned the IA, user flows, wireframes, hi-fi and motion concepts.
5. Key decision and why: not a visual refresh. A new look would not help anyone who could not get through the flow, so he rebuilt the experience around the stuck points. The landing page was rebuilt so the value is clear before sign-up (before/after slider). The testing flow was rebuilt so a user reaches the end without hitting a wall (no capture exists, so it is described in words).
6. Process: a research plan built around one question, 'at which step does the ten-minute assessment promise stop being believed?' Once the Figma designs were approved, he built them himself alongside engineering, using a reusable component system, with features going in through pull requests and code review.
7. Quality: light and dark modes shipped, and the work was done to WCAG guidelines (no compliance claim).
8. Exploring further: a Figma homepage concept that pushes the front-door problem further (the proposition, employer and candidate journeys, a clearer assessment). Labeled as a concept, not shipped.
9. Outcome and evidence: live in production at superpowr.ai. No conversion numbers are published, so the evidence is what shipped plus the self-reported build metrics: 40+ components, duplication cut 35%, 15+ features.
10. Reflection: the work that mattered lived in flows, not pixels. Next, measure where people stop at each step.

### 30 seconds

This summer I was the Product Design and Development intern at Superpowr.ai, an AI career-discovery platform. People were getting stuck in two places: a landing page that didn't explain the product, and the testing flow at its core. I led the redesign end to end. I rebuilt both around where people got stuck and designed them in Figma. Once the designs were approved, I built them as production React components with the engineering team. It's live at superpowr.ai.

### 2 minutes

Superpowr.ai is an AI-powered career-discovery web platform. I joined as the Product Design and Development intern from June to September 2026.

The problem was that the product had real capability underneath, but people couldn't get to it. They got stuck in two places. The first was the front door: the landing page didn't explain the product, so nobody arrived with intent. The second was the main room: people stalled in the testing flow, which is the one thing the product exists to do.

My role was to lead the redesign end to end, and I both designed it and built it. I owned the information architecture, the user flows, the wireframes, the high-fidelity interfaces and the motion concepts for a scroll-driven experience.

The key decision was not to do a visual refresh. A new look wouldn't help anyone who couldn't get through the flow, so I rebuilt the experience around the points where people got stuck. On the landing page, that meant making the product's value clear before anyone signed up. In the testing flow, it meant rebuilding it so a user could reach the end without hitting a wall. I also wrote a research plan around one question: at which step does the ten-minute assessment promise stop being believed?

Once the Figma designs were approved, I built them myself. I worked alongside engineering instead of handing off mockups. I built more than 40 production components in React, TypeScript and Tailwind. A reusable component system cut component duplication by 35 percent, and I shipped more than 15 features through pull requests and code review. I also shipped light and dark modes and worked to WCAG guidelines.

The outcome is that it's live in production at superpowr.ai. I don't have conversion numbers to share, so the evidence is what shipped.

What I took away is that the temptation with a redesign is to make it look different. The work that mattered was making it make sense, and most of that lived in flows, not pixels. Next time, I'd measure where people stop at each step.

### Likely questions

**How did you know where people were getting stuck?**

What's on record is that people stalled in the testing flow and that the landing page didn't explain the product well enough for anyone to arrive with intent. How we knew it, whether from analytics, watching sessions or feedback, isn't written down yet. That's an open question for me to fill in honestly, so in the room I'd name the actual source and not suggest a study I didn't run.

**Did you do user research, or just write a plan?**

My deliverables include a research plan built around one question: at which step does the ten-minute assessment promise stop being believed? It covers what candidates expect before they start, which step feels longest, and what would bring someone back to an unfinished assessment. Whether any of it was run with candidates is an open question. If it was only a plan, I'd say so, and explain how it framed the redesign.

**What did you actually change in the testing flow?**

I rebuilt it around the points where people got stuck, so a user could reach the end without hitting a wall. The old flow isn't publicly archived and the new one needs an account, so I describe it in words. The specific steps I changed are something I'd walk through from memory. They aren't on the page yet.

**What was your role compared to engineering?**

I led the redesign end to end. I owned the IA, flows, wireframes, hi-fi and motion concepts, then shipped the approved Figma designs as production-ready front-end components for the landing page and testing flow, working with leadership and engineering. I built more than 40 components and shipped more than 15 features through pull requests and code review.

**How do you know the redesign worked?**

Honestly, I don't have conversion or lift numbers to share. The evidence I can point to is that it shipped and is live at superpowr.ai, plus the build itself: more than 40 production components, 35 percent less component duplication through a reusable system, and more than 15 features through code review. All of those are self-reported. Measuring step-by-step drop-off is the first thing I'd add.

**Why a redesign of flows rather than a visual refresh?**

Because the problem wasn't how it looked. People couldn't get through the flow or understand the product at the front door, and a new coat of paint doesn't fix either of those. So I rebuilt around the stuck points, the landing page first so the value was clear before sign-up, and the testing flow so people could finish.

**Tell me about accessibility and the light and dark modes.**

I shipped both light and dark modes to production and worked to WCAG guidelines, so interactive elements were reachable and usable, not just present. I don't claim compliance at a particular level. Whether there's a target level or an audit on record is an open question, and why both modes were needed is something I'd explain from my own memory of the project.

**What's the Figma concept on the page? Did it ship?**

No, it's an exploration beyond what shipped. It takes the front-door problem further: how to communicate the talent-matching proposition, how to separate the employer and candidate journeys, and how to make the assessment easier to understand. Its content is placeholder, and the page labels it as a concept, not the production site.

### Open for you

- How did you and the team know people were stalling in the testing flow and that the landing page wasn't explaining the product? Analytics, watching sessions, support messages, or leadership telling you? Is there any number you can share?
- Was any of the research plan actually run with candidates, or is it a plan only? (CLAUDE.md open question.) If you ran even a few sessions, what did you hear?
- What exactly changed in the testing flow? Which steps were cut, reordered, split or explained, and what was the wall people hit? Can you describe the old flow in a sentence or two? No capture exists, so words are all we have. (CLAUDE.md open question.)
- Is there a WCAG audit or target level on record, or was it guideline-driven work only? (CLAUDE.md open question.) What concretely did you change, for example focus states, contrast or keyboard order?
- Who was the redesign mainly for: candidates taking the assessment, employers, or both equally?
- Why did light and dark modes ship? Was it user feedback, brand, or accessibility?
- How did you measure the 35% cut in component duplication, and was the reusable component system yours to set up?
- Is there any signal from after launch, even qualitative (completion, sign-ups, what leadership said)?
- How big was the team: how many engineers, and who did you report to? That would make 'with leadership and engineering' concrete.
- Did the Figma homepage concept come before or after the shipped homepage, and is the concept's '20-minute assessment' a placeholder? The research question says 'ten-minute'.
- May the lab hero voices in src/lab/copy.ts change from 'the front-end I wrote' to 'built with engineering'? (CLAUDE.md open question.)
- Is the new reflection line ('Next, I would measure where people stop at each step') something you would actually say? Or did you already measure drop-off?

## PainSights

### The arc

1. Hook: a doctor isn't diagnosing pain, they're diagnosing a description of it, and some patients can't give one
2. Problem: pain is almost entirely self-reported. When a patient can't communicate (unconscious trauma, sedated ICU, young children, language barriers, neurological impairment), doctors fall back on heart rate, blood pressure or delayed imaging, so hidden injuries get missed and care is hard to prioritize
3. Context and constraint: FigBuild 2026, Figma's student design-a-thon, asked for speculative design rooted in human need around senses beyond the visible. The brief allows a future technology, so the honest frame is a concept, not a validated product
4. Leap: assume a near-future EEG, a brain-activity sensor, that could read pain directly. Pain becomes data a clinician can see. We 3D printed a mock headset to make it tangible
5. For whom (first key decision): design for the clinician, not the patient, because the patients in question are exactly the ones who can't use an interface or say what hurts
6. His role: on a team of three (Ian Simmons, Aryan Taywade, Ujjawal), he designed the clinical dashboard, the screens a doctor works in, built the high-fidelity Figma prototype, and presented the concept at FigBuild
7. Design (second key decision): two clinician questions. For one patient, where and how much: a body model with color-coded severity, chosen over other explored approaches because in triage it has to read at a glance. For the ward, who first: a caseload sorted by current pain
8. Process shown as workflow: patient queue, patient profile, neural pain scan, pain visualization, clinical report; built in Figma and Figma Make, headset modeled in Onshape and Blender
9. Outcome and evidence: an interactive prototype of the full intake-to-report workflow, a printed headset prop, a FigBuild presentation and a Devpost submission. Placeholder patients only; sensing and AI report unvalidated; meant to support clinical judgment, not replace it
10. Reflection: speculative tech is easy to make magical for the wearer; the unmet need was the clinician on the other side of the room deciding who to see first

### 30 seconds

PainSights came out of FigBuild 2026, Figma's student design-a-thon. Pain is almost entirely self-reported, so it breaks when a patient can't talk: unconscious, sedated, a young child. On a team of three, we imagined a future brain sensor that reads pain directly. I designed the clinical dashboard for the doctor, not the patient: a body map that shows where it hurts and how much, and a caseload that shows who to see first. I built the high-fidelity Figma prototype and presented it.

### 2 minutes

PainSights started with one observation. A doctor isn't really diagnosing pain, they're diagnosing a description of it. Pain is one of the few things in medicine that's almost entirely self-reported. So what happens when the patient can't describe it? Think of an unconscious trauma patient, someone sedated in the ICU, a young child, or someone facing a language barrier or a neurological impairment. Doctors fall back on indirect signals like heart rate, blood pressure or delayed imaging, which makes hidden injuries easy to miss and care hard to prioritize.

This was at FigBuild 2026, Figma's student design-a-thon. The brief asked for speculative design rooted in human need, around senses beyond the visible ones. Our team was three people: Ian Simmons, Aryan Taywade and me. We picked the sense nobody can see, and made one speculative leap: a near-future EEG, a brain-activity sensor, that could read pain directly. To make it tangible, we 3D printed a mock headset.

The first real decision was who to design for. The patient wears the sensor, but the patients we care about are exactly the ones who can't use an interface. So we designed for the clinician.

My part was the clinical dashboard, the screens a doctor works in, and building the high-fidelity prototype in Figma and Figma Make. I built it around two questions. For one patient: where does it hurt, and how much? That's a body model with color-coded severity. We tried several approaches and chose color because in triage the reading has to land at a glance. For the whole ward: who comes first? That's a caseload sorted by current pain. The prototype runs from the patient queue to the profile, the scan, the visualization and a mock AI clinical report.

We presented it at FigBuild, and it's on Devpost. I'm clear that it's a concept: the patients are placeholders and the sensing is unvalidated. It's meant to support clinical judgment, not replace it. What I took away is that speculative tech is easy to make magical for the person wearing it. The unmet need was the clinician on the other side of the room, deciding who to see first.

### Likely questions

**What exactly was your role on a team of three?**

I designed the clinical dashboard, which is the screens a doctor works in. I built the high-fidelity Figma prototype and presented the concept at FigBuild. The team was Ian Simmons, Aryan Taywade and me, working in Figma and Figma Make, with the headset modeled in Onshape and Blender. Exactly who did the headset and the other pieces is something I'd answer from memory; it isn't written on the site.

**Why design for the clinician and not the patient?**

Because the patients this is for are exactly the people who can't communicate. They can't describe pain, and they can't use an interface. The patient only needs to wear the sensor. The clinician is the one making the decisions: where it hurts, how much, and who to see first.

**Why color-coded severity on a body map?**

In triage the reading has to land at a glance. A body model shows where it hurts without anyone parsing words like 'sharp' or 'dull' or a number out of ten, and color shows how much. We explored several approaches before landing on it. Which alternatives we tried, I'd name from memory, since the site doesn't list them.

**Did you talk to clinicians or do any research?**

I can't claim that from what's on record. The project started from the FigBuild brief and the problem framing: self-reported pain and how doctors fall back on indirect signals. Whether the team ran interviews or synthesis is an open question I'd answer honestly in the moment. If we didn't, the honest next step is putting the dashboard in front of clinicians.

**Isn't it irresponsible to design around a sensor that doesn't exist?**

The brief asked for speculative design, so the leap was the point. But I keep the limits explicit. The patients are placeholders, not real data. The sensing and the AI report are unvalidated. The concept is meant to support clinical judgment, not replace it. Whether a sensor could read pain this way is unproven.

**What was the outcome?**

An interactive prototype of the full workflow: patient queue, patient profile, neural pain scan, pain visualization and a mock AI clinical report. There was also a 3D-printed mock headset, a presentation at FigBuild 2026, and the Devpost submission. I don't have a placement or judges' feedback on record, so I don't claim one.

**What would you do differently or next?**

The reflection I hold onto is that speculative tech is easy to make magical for the person wearing it, while the unmet need was the clinician deciding who to see first. A natural next step would be testing whether clinicians read and trust the body map and caseload. That's my framing in the interview, not something we did.

**How does this connect to your other work?**

It's the same habit as in Eventully: design around the decision the user has to make quickly. Here, that's a doctor prioritizing patients who can't speak for themselves.

### Open for you

- Did the FigBuild team run any interviews or synthesis, or talk to anyone clinical (a nurse, doctor or pre-med friend) about the problem? This is open in CLAUDE.md. A yes would give 'how we worked' a real research step; a no is fine, and the page stays neutral.
- Which other approaches to showing pain did you explore before color-coded severity (for example numbers, charts or text), and was that your call as the dashboard designer or a team call? The page says 'we explored several approaches' with no names.
- Who did what on the team? You designed the dashboard and built the prototype. Did Ian or Aryan model and print the headset, and did anyone own the AI clinical report screen? This lets you say 'I' and 'they' precisely.
- Did you present alone or as a team, and did FigBuild give any result, placement, judges' feedback or audience reaction you can cite? Nothing about an outcome beyond 'presented' is on record.
- How long did you have? A design-a-thon time box (for example a weekend) is a strong constraint to mention, but the duration is not on record.
- Was the 'Clinical report' AI summary built with an AI tool in Figma Make, or mocked by hand? The page says 'mock AI summary' and 'Figma Make' but not how they connect.
- If you took PainSights further, what would you test first? A one-line 'next step' in your own words would strengthen the ending. I did not write one so as not to put words in your mouth.
- Should the 'At a glance' strip used on Eventully and Superpowr be added to PainSights for consistency?
- Do you approve the proposed home-card summary in src/data/work.ts (first person, with your role)?

## Hands-free reading

### The arc

1. Hook: could you read a book lying in bed with your hands at rest and still feel in control of it?
2. Problem and audience: for people who like to read lying down, holding a tablet or reaching for a screen breaks the comfortable position.
3. Goals: three questions. Are the controls intuitive (usability)? Do people want it (desirability)? Does it make reading more comfortable?
4. Team and constraints: a team of three (Veronique Gunawan, Kaitlyn Liu, Ujjawal) in an HCDE studio, two weeks. The team covered facilitation, running the simulation and documenting observations. Ujjawal's own share is not on record yet.
5. Key design decision: split the jobs. Voice handles deliberate book actions (open a book, bookmark, close the app). Gestures handle page navigation, because turning pages follows the flow of reading.
6. Key method decision: test the behavior before building recognition. In a Wizard of Oz setup, a hidden teammate drove an iPad while the book was projected on the ceiling above a participant lying down, and a camera recorded each session. The two weeks went into the questions, not into building recognition.
7. Outcome and evidence: three exploratory sessions. Gestures felt intuitive. Voice needed experimentation and clearer instructions. Comfort was promising, but some participants preferred a tablet ('It's not for me', video 1:04). Ceiling projection raised practical questions. Caveats: recognition was simulated, and the study did not assess accessibility.
8. What next: command onboarding, visual and audio feedback, a downward swipe in place of clapping, and a single-page view with other hardware setups. All of these are proposed and untested.
9. Reflection: a convincing simulation surfaces the right questions before the technology exists. A gesture people understand still does not make them want the product, so desirability and feedback get tested alongside the interaction.

### 30 seconds

Hands-free reading was a two-week HCDE studio project with two teammates. The question was simple: could someone read lying in bed, hands at rest, and still feel in control of a book? We gave voice the book actions and gestures the page turns. Then we faked the system with a Wizard of Oz test, where a teammate secretly drove an iPad and the book was projected on the ceiling. Across three participants, gestures felt intuitive and comfort was promising, but interest was mixed.

### 2 minutes

Hands-free reading started with a small, everyday problem. If you like to read lying down, holding a tablet or reaching for a screen keeps pulling you out of that comfortable position. So the question was: could someone lie back, keep their hands free, and still feel in control of a book?

It was a two-week HCDE studio project with a team of three: Veronique Gunawan, Kaitlyn Liu and me. We went in with three questions. Do the controls feel intuitive? Do people actually want this? And does it make reading more comfortable?

The first design decision was to give each input one job. Voice handled the deliberate book actions: open a book, create a bookmark, close the app. Gestures handled page navigation, because turning a page follows the flow of reading, while the book actions happen at one specific moment.

The second decision was how to test it. We had two weeks, and building real voice and gesture recognition was not what we needed to learn. So we used a Wizard of Oz setup. A participant lay under an eBook interface projected on the ceiling and gave voice or gesture commands. A hidden teammate operated the iPad to simulate the system, and a camera recorded each session. Across the team we covered facilitation, running the simulation and documenting observations.

We ran three exploratory sessions. Gestures felt intuitive: people understood the page-turning motion. Voice took more experimentation and needed clearer instructions. The concept felt comfortable, but that did not guarantee adoption. One participant said "I like the flipping pages", and another said "It's not for me" and preferred a tablet. The ceiling projection also raised practical questions about the real setup. Recognition was simulated, so this tells us how the controls felt, not how well recognition would work.

The next iteration we proposed would add onboarding with example commands, visual and audio feedback so you know you were heard, a downward swipe in place of clapping, and a single-page view on different hardware. None of that has been tested yet.

What I took away is that a convincing simulation can surface the right questions before the technology exists, and that comfort and desirability have to be tested alongside the interaction itself.

### Likely questions

**What was your specific role on the team?**

It was a team of three: Veronique Gunawan, Kaitlyn Liu and me. Across the team we covered facilitation, operating the simulation and documenting observations. Ujjawal has to fill in his own part here: it is an open question on record, and he should not guess or overclaim. Prepare one honest sentence on what you personally did and decided.

**Why a Wizard of Oz prototype instead of building voice and gesture recognition?**

We had two weeks, and our questions were about behavior: do the controls feel intuitive, do people want this, is it more comfortable. A hidden teammate on the iPad let us test all three without implementing recognition. The trade-off is that the study shows how the controls felt, not how well recognition would work.

**Why voice for book actions and gestures for page turns?**

Each input got one clear job. Turning pages follows the flow of reading, so it became a physical motion. Opening a book, bookmarking or closing the app happens at a specific moment, so each became a deliberate spoken command. Whether the team weighed other splits is not on record, so I would not claim alternatives were compared.

**Three participants is a small sample. What can you actually claim?**

Only exploratory findings. Three sessions can show where people stumble and how they react, and they did: gestures were understood, voice needed more guidance, and interest varied. They cannot show how common those reactions are. The study also was not designed to assess accessibility needs.

**What was the most surprising finding?**

That comfort did not guarantee adoption. The hands-free setup felt comfortable, but some participants still preferred holding a tablet. One said plainly, "It's not for me". That is a desirability problem, not a usability one, and better controls would not fix it on their own.

**What would you change in the next iteration?**

Four proposed changes, all untested: onboarding with clear command examples, because voice commands required experimentation; visual and audio feedback, because people needed to know whether an input was recognized; a downward swipe in place of clapping, to refine the gesture set; and a single-page view on other hardware setups, because the ceiling projection raised practical concerns.

**Was this designed for people with disabilities?**

No. It was framed around comfortable reading in bed, and the study was not designed to assess accessibility needs. Whether any participants had motor or vision impairments is an open question; the assumption on record is no, so I would not present it as an accessibility study.

**How did participants know the system had heard them?**

That was one of the gaps. In the study, users needed to know whether an input was recognized, which is why visual and audio system feedback is the second proposed change. What feedback the prototype itself gave, if any, is not on record.

### Open for you

- What was your own role in the three-person team (facilitator, the hidden 'wizard' on the iPad, note-taker, or designing the interface and commands), and what did you personally decide or make? (CLAUDE.md open question.) This is the biggest gap in the story.
- Which HCDE course and quarter was this? (CLAUDE.md open question.)
- Were any participants recruited for motor or vision impairments? The page assumes no and says the study was not designed to assess accessibility. (CLAUDE.md open question.)
- Out of the three participants, how many preferred a tablet, and how many struggled with the voice commands? Counts would make the findings concrete.
- What did the clap do in the gesture set, and why did the team propose a downward swipe instead?
- Is the stated reason for the voice and gesture split right (a motion for what follows the reading, a spoken command for a deliberate action)? Did the team consider other splits, such as voice for everything?
- Were participants given the list of voice commands before the session, or did they have to discover them? This decides whether the 'onboarding' fix answers a discoverability problem or a recall problem.
- How were the sessions analysed: notes, the camera footage, a rubric for usability, desirability and comfort?
- Was the ceiling interface designed by the team (and by you), or was it an existing eBook app shown on a projected iPad?

## ArtisanCrafts

### The arc

1. Hook: a more human way to shop handmade. Behind every object, a person.
2. Problem: online, a handmade object can look like any other product because its maker, materials and process get lost, yet those details are what make it worth choosing.
3. For whom: the course brief's fictional handmade business moving beyond pop-ups and social media, and its buyers, represented by a persona of a thoughtful gift buyer (Olivia, fictional).
4. My role: I designed it end to end for the IBM UX Design Capstone in Spring 2026: research, persona, competitive analysis, journey mapping, information architecture, high-fidelity Figma prototype.
5. Constraints: a course brief with a fictional business and prototype content; no launched store; no shopper testing yet, so the persona is a design lens, not research evidence.
6. Process: brief, then three buyer questions (what is it, who made it, can I buy with confidence), then persona and hypothesis, competitive analysis and journey mapping, then IA and hi-fi screens following the journey: find, judge, buy.
7. Decision 1 (discovery): several doorways on the homepage (category, featured objects, meet an artisan), with categories early so a shopper is not forced through stories. Why: editorial content builds connection but adds length.
8. Decision 2, the central one (trust): maker identity, materials, process, shipping and returns on the product page beside the buy button, not on a separate brand page. Why: answer practical and human questions at the moment of decision, before they become reasons to leave.
9. Decision 3 (checkout): carry that clarity through cart, checkout, confirmation, with support pages one step away and one visual system throughout.
10. Outcome and evidence: a connected, clickable Figma prototype covering discovery, product detail, cart, checkout and support pages (the evidence is the prototype itself). No usability or business results are claimed.
11. Next: a task-based usability study with prospective gift buyers: choose a gift, evaluate its sourcing, explain the order total before checkout.
12. Reflection: in handmade, the story is product information; a persona can point a design in a direction but only shoppers can confirm it, so the next step is a study, not more screens.

### 30 seconds

ArtisanCrafts was my IBM UX Design Capstone in spring 2026. The problem: when you buy handmade online, the maker, the materials and the process get lost, and those are the reasons to choose it. I designed a marketplace concept end to end, from research and a persona through information architecture to a clickable Figma prototype. The key decision was putting the maker and the product details right beside the buy button. It has not been tested with shoppers yet, so that study is the next step.

### 2 minutes

ArtisanCrafts was my capstone for the IBM UX Design course, in spring 2026. The brief was a fictional handmade business that wanted to move beyond pop-ups and social media into its own online store.

The problem I focused on: online, a handmade object can look like any other product. The things that make it worth choosing, who made it, what it is made of and how, are easy to lose. So I framed the whole experience around three questions a buyer asks: what is this object, who made it, and can I feel confident buying it?

My role was the whole design process for the course. I built a persona, Olivia, a thoughtful gift buyer. She is fictional, a design lens rather than a research participant, and she gave me a working hypothesis: showing the person and process behind a product helps a buyer judge its value. Alongside that I did a competitive analysis and journey mapping, then planned the information architecture and built high-fidelity screens in Figma.

The prototype follows the buyer's path. First, finding something: the homepage has several doorways, shop by category, featured objects, or meet an artisan. Stories build connection but make a page long, so I put categories early, so people can start shopping without reading everything.

Second, judging it, which was the central decision. On the product page, the maker's name, an artisan section, materials, dimensions, process, shipping and returns all sit beside the buy button, not on a separate brand page. The idea is to answer those questions before they become reasons to leave.

Third, buying it: cart, checkout and confirmation, with shipping, returns and contact pages one step away.

What came out of it is a connected, clickable prototype. I am careful not to claim more: it has not been tested with shoppers, and the ratings and maker bios are placeholder content. The next step is a task-based usability study: ask gift buyers to choose a gift, evaluate its sourcing and explain the total before checkout.

What I learned is that a persona can point a design in a direction, but only real shoppers can confirm it.

### Likely questions

**What was your role? Was this a team project?**

I designed it end to end for the IBM UX Design Capstone: research, persona, competitive analysis, journey mapping, information architecture and the high-fidelity Figma prototype. (Whether it was fully solo is for Ujjawal to confirm; the page calls it an independent course project.)

**Did you talk to real users?**

Honestly, the persona, Olivia, is fictional. She was a design lens, not someone I interviewed, and the main hypothesis has not been tested with shoppers. That is why the case study ends with a usability study plan instead of results. (If Ujjawal did any interviews or surveys, this answer should change; it is an open question.)

**What was the most important design decision and why?**

Putting the maker's identity, materials, process, shipping and returns on the product page next to the buy button, instead of on a separate brand page. For handmade goods those details are why you would choose the object, so they need to be there at the moment you decide, before an unanswered question makes you leave.

**What trade-offs did you make?**

Maker stories build connection but make pages long. On the homepage I put product categories early so someone who already knows what they want can start shopping without reading every story, and someone browsing can still follow a story.

**What did the competitive analysis tell you?**

I used competitive analysis and journey mapping alongside the persona to plan the structure. (The specific products compared and findings are not on record yet; Ujjawal should fill this in from his capstone file.)

**How do you know the design works?**

I do not yet, and I do not claim a conversion lift or usability result. The evidence today is the connected prototype covering discovery, product detail, cart, checkout and support pages. I would run a task-based study: choose a gift, evaluate its sourcing, explain the order total, and watch where people need help.

**Your resume says responsive. Did you design for mobile?**

The case study shows desktop screens. (Whether mobile frames exist in the Figma file is an open question for Ujjawal; answer only from what the file contains.)

**What would you do differently?**

Get the hypothesis in front of real shoppers sooner. A persona pointed the design in a direction, but only shoppers can confirm whether maker stories and trust details actually change how they choose.

### Open for you

- Did you do this capstone on your own? The page says 'independent course project' and the resume says 'Designed'; if it was solo, the role line can say 'on my own'.
- What did the competitive analysis compare (which marketplaces or makers' shops) and what did you take from it? One finding tied to a decision would make the process section much stronger.
- Did you talk to any real shoppers or makers (interviews, surveys, informal tests), or was research desk research plus the persona? The resume header says 'User Research' while the page says Olivia is fictional and the hypothesis is untested.
- The resume says 'responsive marketplace'. Do mobile or tablet frames exist in the Figma file? If so, one could be shown and mentioned.
- What did your journey map show, for example where you expected a gift buyer to hesitate? That would give the product-page decision a stronger 'why'.
- Is the reflection wording ('a persona can point a design in a direction, but only shoppers can confirm it') how you would put it?
- Is the course brief detail right: a fictional handmade business moving beyond pop-ups and social media?
- Did you get any feedback on the capstone (peer review, grading comments) that could be quoted as evidence, labelled as course feedback?
