# Case study stories

Your five case studies as stories you can tell out loud. Each one has the slides in order (the headline on screen, then what you say), a 30-second version, and likely interview questions with honest answers. The slides match the case pages, so in a presentation you can press Shift+P on any case page and talk through it slide by slide.

Everything here comes from your resume, the case pages and the facts you confirmed. Where an answer depends on something only you know, it says so. Fill those in before an interview, then talk through the slides out loud a few times until it sounds like you.

## Questions only you can answer

Answering these makes the stories stronger. Nothing on the site changes until you do.

- **Hands-free reading:** what was your role on the three-person team? Which HCDE course and quarter? How many participants preferred holding a tablet?
- **Superpowr.ai:** how did you know people stalled (data, feedback, your own testing)? Was any of the research plan run with candidates? Is the assessment about ten minutes or 20?
- **Eventully:** why are the matcher weights 55 / 35 / 10? How does Clubly relate to the class project, and who was on it? Are the insight quotes verbatim? Did the "connected through friends" mindset shape a feature?
- **PainSights:** did the FigBuild team run interviews or synthesis? Which alternatives to the body map did you explore?
- **ArtisanCrafts:** what did the competitive analysis find? Do mobile frames exist?
- **Lab copy:** may the hero voices say past tense for Eventully and "built with engineering" for Superpowr?

## Eventully

### The slides

**Cover. Eventully: a campus platform I founded to help UW students find clubs that fit them, and help officers run them.**
"Eventully is a campus platform I founded in June 2024. I did the research, design, build and testing myself, in Figma, Flask, Tailwind CSS and PostgreSQL. It was previously deployed at eventully.org, and what you see here comes from running the code locally."

**01 The problem. UW has 1,231 student organizations, and I still couldn't find one that fit me.**
"HuskyLink lists all of them, across 18 categories, but scrolling it was overwhelming. I wanted clubs that matched my interests, my major and the time I had. Once I joined clubs, the next problem was finding meeting times and coordinating. So Eventully has two audiences: students finding a club, and the officers running one."

**02 What I found. Interest alone didn't pick a club, and students started from different places.**
"I ran a student survey, interviewed about 30 students and reached out to about 30 club officers. Schedule and commitment mattered too. Some students were still exploring and needed a guided first step. Others already knew what fit their schedule and needed to narrow the list. And the officers struggled with scheduling, attendance and coordination."

**03 Decision 1. I put structure first and kept AI search as one path.**
"I tested an AI-first search box against structured discovery with students. A blank prompt makes you describe what you want before you know what exists, and students who were still exploring couldn't do that yet. So categories and guided preferences come first, and AI search is there for students who already know. That was comparative user testing, not a controlled A/B experiment."

**04 Decision 2. Every match shows why it fits, so students can trust the shortlist.**
"The matcher scores every club on category, 55 points, major, up to 35, and time commitment, 10, and each card lists the reasons. I first worked out this flow in Clubly, an HCDE design project where I did the information architecture and the high-fidelity student screens. The score is a ranking heuristic, not a probability of fit, and commitment is read from description keywords."

**05 The solution. Finding a club happens once, so I also built for the officers who run one.**
"Students join clubs, save them and RSVP to events. Officers claim their club, an admin approves it, and then they edit the listing, post events, see who is coming and message members. Permissions and RSVP limits are checked on the server."

**06 Outcome. In testing, students found clubs they wanted to attend within minutes.**
"I ran usability tests with 20+ students on HuskyLink and on Eventully. On HuskyLink it was browse, scroll, repeat. On Eventully it was preferences, shortlist, explore. Those are usability observations, so I don't claim a precise time saving. As the founder I can also report that it served 2,000+ users, with RSVPs and discovery for 200+ events. I cut page load time 45% through query and asset optimization, it ranks all 1,231 organizations in under 200 ms, and it has 53 automated tests and role-based access for 3 user types, with .edu-verified sign-up."

**07 What I learned. Give people a starting point, then let them choose their path.**
"Next, I'd measure whether students who find a club keep showing up."

### 30 seconds

Eventully is a campus platform I founded, previously deployed at eventully.org. UW has 1,231 student organizations, and I still couldn't find one that fit me. I surveyed students, interviewed about 30 and reached out to about 30 officers, and found that students start from different places. So I put structured discovery first, made every match explain why it fits, and built tools for officers. In testing with 20+ students, they found clubs they wanted within minutes.

### Likely questions

**What exactly was your role? Did you work alone?**

I'm the founder. I ran the research, designed it, built it in Flask and Tailwind CSS, and tested it with students. The early interaction design came out of Clubly, an HCDE design project on the same problem, where I did the information architecture and took the student experience from mid to high fidelity. Who else was on that project and what they did is something I would need to state precisely (open: Clubly team and course).

**Why didn't you go AI-first? Everyone is building chat search.**

I tested an AI-first prompt against structured discovery with students. A blank prompt assumes you can already describe what you want; students who were still exploring needed a clearer place to start. So categories and guided preferences come first, and AI search is kept as one path for people who know what they are after. That was comparative user testing, not a controlled A/B experiment.

**How does the matching work, and how did you pick the weights?**

It is deterministic. Category is worth 55 points, major up to 35, and time commitment 10, and every card lists the reasons. Commitment is inferred from description keywords, so the score is a ranking heuristic, not a probability of fit. Why exactly 55, 35 and 10 is something I have to answer from my own notes; it is not written up on the site yet.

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
- The two student mindsets on the page ('I don't know where to start', 'I know what fits my schedule'): are these verbatim quotes or composite mindsets? An earlier draft also had 'I found my club through friends'; did anything in the product respond to that?
- The student survey: roughly how many responses, and what was the main finding you can quote?
- The 20+ usability sessions: what tasks did students do, and how did you judge 'within minutes'?
- How were the founder-reported numbers measured (2,000+ users, 200+ events, 45% faster page loads, under 200 ms ranking): which analytics or tool, and what was the 45% baseline?
- Open question from CLAUDE.md: is 'Earlier: the first full rebuild, July 2026' the right month for the cream-and-gold rebuild?
- Open question from CLAUDE.md: is the work still ongoing while the public site is offline (a free Render service named eventully still runs at eventully.onrender.com)? Why did eventully.org go offline, and is it coming back?
- Open question from CLAUDE.md: may the lab hero voices in src/lab/copy.ts use past tense for Eventully (see the proposal)?
- What would you do differently if you started Eventully again? A concrete answer would make the reflection stronger than 'measure more'.

## Superpowr.ai

### The slides

**Cover. Superpowr.ai: I led the end-to-end redesign of an AI career-discovery platform, from Figma to production code.**
"From June to September 2026 I was the Product Design and Development intern at Superpowr.ai. I worked with leadership and engineering, in Figma, React, TypeScript and Tailwind CSS. This is the redesigned homepage in dark mode, captured from the live site."

**01 The problem. People got stuck in two places before they reached what the product does.**
"The first was the front door: the landing page didn't explain the product, so nobody arrived with intent. The second was the main room: people stalled in the testing flow, which is the one thing the product exists to do."

**02 How I approached it. I planned research to find the step where candidates give up, and why.**
"The core question was: at which step does the ten-minute assessment promise stop being believed? Around that, I owned the information architecture, user flows, wireframes, high-fidelity screens and motion concepts. This is from my research plan. It's a plan, not findings."

**03 The call. I fixed where people got stuck, not how it looked.**
"I could have done a visual refresh: a new look on the same flows. I chose to rebuild the stuck points instead, because a new look wouldn't help anyone who couldn't get through the flow."

**04 The redesign. The landing page now explains the product before anyone signs up.**
"Here's the original homepage next to the redesigned one. I also rebuilt the testing flow so people could reach the end without hitting a wall. It sits behind an account, so I describe it rather than show it. Separately, I explored a homepage concept in Figma that splits the employer and job seeker journeys. That one is a concept, not the shipped site."

**05 Outcome. I built the approved designs with engineering, and it's live at superpowr.ai.**
"I don't have conversion numbers to share, so the evidence is what shipped. By my own count, I built 40+ production front-end components in React, TypeScript and Tailwind CSS, cut component duplication 35% through a reusable component system, and shipped 15+ features through pull requests and code review. I also shipped light and dark modes and worked to WCAG guidelines. You can switch this page between both modes."

**06 What I learned. A redesign isn't about looking different. It's about making sense.**
"Most of that work lived in flows, not pixels. Next, I'd measure where people stop at each step, so the next version is judged by who gets through."

### 30 seconds

From June to September 2026 I was the Product Design and Development intern at Superpowr.ai, an AI career-discovery platform. People got stuck in two places: a landing page that didn't explain the product, and the testing flow at its core. Instead of a visual refresh, I redesigned both around where people got stuck, then built the approved designs with engineering. By my own count that's 40+ production components and 15+ features shipped. It's live at superpowr.ai.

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

No, it's an exploration beyond what shipped. It takes the front-door problem further: how to communicate the talent-matching proposition, how to separate the employer and job seeker journeys, and how to make the assessment easier to understand. Its content is placeholder, and the page labels it as a concept, not the production site.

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

### The slides

**Cover. PainSights: a speculative clinical dashboard that shows doctors where a patient hurts, even when the patient cannot say.**
"PainSights came out of FigBuild 2026, Figma's student design-a-thon, in March. There were three of us: Ian Simmons, Aryan Taywade and me. I designed the clinical dashboard and built the hi-fi Figma prototype."

**01 The problem. Pain is self-reported, so patients who cannot talk cannot tell a doctor what hurts.**
"Think of an unconscious trauma patient, someone sedated in the ICU, a young child, or someone facing a language barrier. Doctors fall back on heart rate, blood pressure or delayed imaging, so hidden injuries get missed when time matters. Our question was: how might we help doctors see pain in patients who cannot tell them?"

**02 How we approached it. We imagined a sensor that reads pain, so pain becomes data a doctor can see.**
"FigBuild asked for speculative design around senses we cannot see. We assumed a near-future EEG, a brain-activity sensor, and 3D printed a mock headset for the patient to wear. We modeled it in Onshape and Blender."

**03 Decision 1. We designed the screens for the doctor, not for the patient wearing the sensor.**
"The question was who gets the interface. These patients can't give input, so the patient only wears the sensor, and the screens go to the person who acts on the reading."

**04 Decision 2. We showed pain as color on the body, so a doctor reads it at a glance.**
"Earlier versions pinned pain as dots on a simple outline, or showed a detailed nervous system model with the pain only listed beside it. We landed on pain glowing where it is on a body model, colored by how bad it is. Nobody has to parse 'sharp' or a number out of ten."

**05 The solution. The dashboard answers two questions: where does it hurt, and who do I see first?**
"A doctor goes from the patient queue to a profile, runs a scan, reads the pain map, then opens a mock AI report. After a scan, the pain points sit on the body, ranked by severity, and the queue flags patients who can't communicate for a scan. The patients and readings are placeholders."

**06 Outcome. I presented it at FigBuild as a clickable prototype, and it's on Devpost.**
"It's a concept, not a product. The sensing is unproven, and the AI report is a mock meant to support a doctor's judgment, not replace it. The prototype and the Devpost submission are linked here."

**07 What I learned. Speculative tech is easy to make magical for the person wearing it.**
"The unmet need was the clinician on the other side of the room."

### 30 seconds

PainSights came out of FigBuild 2026, Figma's student design-a-thon, on a team of three. Pain is self-reported, so patients who can't talk can't tell a doctor what hurts. We imagined a future brain sensor that reads pain, and designed the screens for the doctor, not the patient. I designed the dashboard: pain shown as color on a body model, and a queue that shows who to see first. It's a concept, and I built the clickable prototype.

### Likely questions

**What exactly was your role on a team of three?**

I designed the clinical dashboard, which is the screens a doctor works in. I built the high-fidelity Figma prototype and presented the concept at FigBuild. The team was Ian Simmons, Aryan Taywade and me, working in Figma and Figma Make, with the headset modeled in Onshape and Blender. Exactly who did the headset and the other pieces is something I'd answer from memory; it isn't written on the site.

**Why design for the clinician and not the patient?**

Because the patients this is for are exactly the people who can't communicate. They can't describe pain, and they can't use an interface. The patient only needs to wear the sensor. The clinician is the one making the decisions: where it hurts, how much, and who to see first.

**Why color-coded severity on a body map?**

A doctor has to read it at a glance. A body model shows where it hurts without anyone parsing words like 'sharp' or a number out of ten, and color shows how much. Earlier versions pinned pain as dots on a simple outline, or showed a detailed nervous system model with the pain only listed beside it. Glowing color on the body read faster than both.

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
- The page names two earlier versions before color on the body: dots on a simple outline, and a detailed nervous system model with the pain listed beside it. Is that right, and was the final choice your call as the dashboard designer or a team call?
- Who did what on the team? You designed the dashboard and built the prototype. Did Ian or Aryan model and print the headset, and did anyone own the AI clinical report screen? This lets you say 'I' and 'they' precisely.
- Did you present alone or as a team, and did FigBuild give any result, placement, judges' feedback or audience reaction you can cite? Nothing about an outcome beyond 'presented' is on record.
- How long did you have? A design-a-thon time box (for example a weekend) is a strong constraint to mention, but the duration is not on record.
- Was the 'Clinical report' AI summary built with an AI tool in Figma Make, or mocked by hand? The page says 'mock AI summary' and 'Figma Make' but not how they connect.
- If you took PainSights further, what would you test first? A one-line 'next step' in your own words would strengthen the ending. I did not write one so as not to put words in your mouth.
- Do you approve the proposed home-card summary in src/data/work.ts (first person, with your role)?

## Hands-free reading

### The slides

**Cover. Hands-free reading: a team study. Could people read in bed with voice and gestures, hands at rest?**
"This was a two-week HCDE studio project with Veronique Gunawan and Kaitlyn Liu. We tested it Wizard of Oz style with three participants. This is the reading interface, projected on the ceiling."

**01 The problem. Reading in bed means holding a tablet or reaching for it, and that breaks the comfort.**
"So we asked: could someone lie back, keep their hands free, and still feel in control of the book?"

**02 How we approached it. We faked the technology so the two weeks went into testing the experience.**
"We could build voice and gesture recognition, or simulate it. We chose Wizard of Oz: the reader speaks or gestures, and a hidden teammate on an iPad makes the book respond. We were testing whether the controls felt easy, comfortable and wanted, and none of that needs working recognition. This is the hidden side: projector, laptop and iPad."

**03 The call. We gave each input one job: gestures turn pages, voice handles the book.**
"A page turn follows the flow of reading, so it suits a motion. Opening a book, bookmarking or closing the app are deliberate moments, so they suit a spoken command."

**04 Outcome. The page-turn gesture clicked. But comfort didn't mean people wanted it.**
"Lying back felt comfortable, but interest varied, and some participants preferred holding a tablet. One said 'I like the flipping pages.' Another said 'It's not for me.' These were three exploratory sessions with simulated recognition, so they show how the controls felt, not how well recognition would work, and they didn't assess accessibility needs. The video of the sessions is right here."

**05 What we'd change. Next we'd teach the commands, confirm every input, and rethink the hardware.**
"Voice commands took trial and error, so we'd add onboarding with example commands. People couldn't tell if an input registered, so we'd add visual and audio feedback. Clapping needed work, so we'd try a downward swipe. And the ceiling projector raised setup questions, so we'd test a single-page view and other hardware. These are proposals, not yet tested."

**06 What I learned. An interaction can work and still not be wanted. Now I test both.**
"A simple simulation showed us that in two weeks, before any recognition was built."

### 30 seconds

Hands-free reading was a two-week HCDE studio project with two teammates. We asked: could someone read lying in bed, hands at rest, and still feel in control of the book? Gestures turned pages and voice handled the book. We faked the technology with a Wizard of Oz test, where a hidden teammate drove an iPad. With three participants, the page-turn gesture clicked, but comfort didn't mean they wanted it. Now I test whether people want something, not just whether it works.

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

### The slides

**Cover. ArtisanCrafts: a handmade marketplace I designed end to end in Figma, built so buying from a maker online still feels personal.**
"This was my IBM UX Design Capstone in spring 2026. I did the research, persona, journey map, information architecture and hi-fi prototype in Figma. It's a course concept, not a launched store. This is the homepage from the prototype."

**01 The problem. Online, a handmade object looks like any other product. The maker and the craft get lost.**
"The IBM brief was a fictional handmade business moving past pop-ups and social media. It needed a store that sells and still keeps the personal connection of buying from a maker."

**02 How I approached it. I designed around three buyer questions: what is it, who made it, can I trust it?**
"I ran a competitive analysis and mapped the journey of a gift-buyer persona, Olivia Carter, then planned the information architecture and built high-fidelity screens. Olivia is a fictional persona, not someone I interviewed."

**03 Decision 1. I put the maker's story on the product page, right beside the buy button.**
"The other option was a separate brand page, but that puts the story one click away from the decision. So maker, materials and process sit next to price, shipping and returns. That page is where the buyer decides, so I tried to answer their questions there, before they become reasons to leave. The ratings, prices, maker bios and sustainability labels here are illustrative."

**04 Decision 2. Stories make a page longer, so I put categories first on the homepage.**
"People can shop a category, browse featured objects or meet an artisan. Someone who knows what they want can start shopping without reading every section."

**05 Outcome. The result is a clickable journey from homepage to order confirmation.**
"It also covers cart, checkout, shipping, returns, contact, account and sustainability pages. No shoppers have used it yet, so there's no conversion data, but you can walk through the prototype."

**06 What I learned. A persona can point a design in a direction. Only shoppers can confirm it.**
"So my next step is a study, not more screens: ask gift buyers to choose a gift, judge its sourcing, and explain the total before they check out."

### 30 seconds

ArtisanCrafts was my IBM UX Design Capstone in spring 2026, a handmade marketplace I designed end to end in Figma. Online, a handmade object looks like any other product, and the maker gets lost. I designed around three buyer questions: what is it, who made it, can I trust it? The key call was putting the maker's story on the product page, right beside the buy button. It's a clickable prototype, not tested with shoppers yet, so that study comes next.

### Likely questions

**What was your role? Was this a team project?**

I designed it end to end for the IBM UX Design Capstone: research, persona, competitive analysis, journey mapping, information architecture and the high-fidelity Figma prototype. (Whether it was fully solo is for Ujjawal to confirm; the page says I designed it end to end, and does not say solo.)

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

- Did you do this capstone on your own? The page says you designed it end to end and the resume says 'Designed'; if it was solo, the role line can say 'on my own'.
- What did the competitive analysis compare (which marketplaces or makers' shops) and what did you take from it? One finding tied to a decision would make the process section much stronger.
- Did you talk to any real shoppers or makers (interviews, surveys, informal tests), or was research desk research plus the persona? The resume header says 'User Research' while the page says Olivia is fictional and the hypothesis is untested.
- The resume says 'responsive marketplace'. Do mobile or tablet frames exist in the Figma file? If so, one could be shown and mentioned.
- What did your journey map show, for example where you expected a gift buyer to hesitate? That would give the product-page decision a stronger 'why'.
- Is the reflection wording ('a persona can point a design in a direction, but only shoppers can confirm it') how you would put it?
- Is the course brief detail right: a fictional handmade business moving beyond pop-ups and social media?
- Did you get any feedback on the capstone (peer review, grading comments) that could be quoted as evidence, labelled as course feedback?
