// Captures stills of the real, locally running Eventully app for the case-study film.
// Usage: node scripts/film/eventully/capture.mjs [--base http://127.0.0.1:5055] [--out <dir>]
// Needs a fresh database (no "Alex" account yet). Every screen is the real app; the only
// data typed in is a fictional student, "Alex", plus one club claim and one event posted by Alex.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');

const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1]]);
  return acc;
}, []));
const BASE = args.base || 'http://127.0.0.1:5055';
const OUT = args.out || '/tmp/eventully-capture';
fs.mkdirSync(OUT, { recursive: true });

const ALEX = { name: 'Alex', email: 'alex@example.edu', password: 'alex-demo-2026' };
const ADMIN = { email: 'demo@uw.edu', password: 'demopass123' };
const PICK = { categories: ['Engineering/Tech', 'Arts/Creative', 'Professional Development'], major: 'Computer Science', commitment: 'medium' };

const boxes = {};
const browser = await chromium.launch();

async function newSession() {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    ignoreHTTPSErrors: true,
    reducedMotion: 'reduce',
  });
  const page = await ctx.newPage();
  return { ctx, page };
}

async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

// Records bounding boxes (page CSS px, document coordinates) for named selectors.
async function measure(page, name, sels) {
  const out = {};
  for (const [key, sel] of Object.entries(sels || {})) {
    const r = await page.evaluate((s) => {
      const el = typeof s === 'string' ? document.querySelector(s) : null;
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height };
    }, sel);
    if (!r) console.warn(`  missing ${key}: ${sel}`);
    out[key] = r;
  }
  const docH = await page.evaluate(() => document.documentElement.scrollHeight);
  boxes[name] = { url: page.url().replace(BASE, ''), docH, ...out };
}

async function shot(page, name, { full = false, sels } = {}) {
  await settle(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await measure(page, name, sels);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: full });
  console.log('shot', name, boxes[name].url, full ? `(full ${boxes[name].docH}px)` : '');
}

// Marks an element so measure() can find it by a stable selector.
async function tag(page, sel, id, nth = 0) {
  await page.evaluate(([s, id, n]) => {
    const el = [...document.querySelectorAll(s)][n];
    if (el) el.setAttribute('data-film', id);
  }, [sel, id, nth]);
}
async function tagText(page, sel, text, id) {
  await page.evaluate(([s, t, id]) => {
    const el = [...document.querySelectorAll(s)].find((e) => e.textContent.trim().includes(t));
    if (el) el.setAttribute('data-film', id);
  }, [sel, text, id]);
}
const F = (id) => `[data-film="${id}"]`;

// ---------- Student journey ----------
const { ctx, page } = await newSession();

await page.goto(BASE + '/');
await tag(page, '.make-hero h1', 'headline');
await tag(page, '.make-stat-row > div', 'count');
await tag(page, '.hero-actions .btn-hero', 'findclubs');
await tagText(page, 'nav a, header a', 'Get started', 'getstarted');
await shot(page, '01-landing', { sels: { headline: F('headline'), count: F('count'), findclubs: F('findclubs'), getstarted: F('getstarted') } });
await tag(page, '.category-strip', 'cats');
await tag(page, '.trust-strip', 'trust');
await shot(page, '01-landing-full', { full: true, sels: { cats: F('cats'), trust: F('trust') } });

await page.goto(BASE + '/register');
await page.fill('#name', ALEX.name);
await page.fill('#email', ALEX.email);
await page.fill('#password', ALEX.password);
await page.fill('#confirm_password', ALEX.password);
await tag(page, 'main form button[type=submit]', 'submit');
await shot(page, '02-register', { sels: { submit: F('submit'), name: '#name', email: '#email' } });
await Promise.all([page.waitForNavigation(), page.click('main form button[type=submit]')]);

// Onboarding: one capture per real selection, so the film can step through them.
const onboardingSels = async () => {
  const sels = {};
  const labels = await page.$$eval('.category-check label', (ls) => ls.map((l) => l.textContent.trim()));
  for (const c of PICK.categories) {
    const i = labels.indexOf(c);
    sels['cat:' + c] = `.category-check:nth-child(${i + 1}) label`;
  }
  sels.major = '#major';
  sels.medium = 'label[for=medium]';
  sels.submit = 'main form button[type=submit]';
  sels.grid = '.category-grid';
  return sels;
};
// The welcome flash dismisses itself after five seconds; wait so every onboarding state has the same layout.
await page.waitForTimeout(6000);
await shot(page, '03-onboarding-0', { full: true, sels: await onboardingSels() });
let step = 1;
for (const c of PICK.categories) {
  await page.check(`.category-check input[value="${c}"]`);
  await shot(page, `03-onboarding-${step++}`, { full: true, sels: await onboardingSels() });
}
await page.selectOption('#major', PICK.major);
await shot(page, `03-onboarding-${step++}`, { full: true, sels: await onboardingSels() });
await page.check(`#${PICK.commitment}`);
await shot(page, `03-onboarding-${step++}`, { full: true, sels: await onboardingSels() });
await Promise.all([page.waitForNavigation(), page.click('main form button[type=submit]')]);

// Recommendations
const recSels = { eyebrow: '.page-hero .eyebrow', h1: '.page-hero h1' };
for (let i = 0; i < 6; i++) {
  recSels[`card${i}`] = `.club-grid > .club-card:nth-child(${i + 1})`;
  recSels[`score${i}`] = `.club-grid > .club-card:nth-child(${i + 1}) .match-score`;
  recSels[`reasons${i}`] = `.club-grid > .club-card:nth-child(${i + 1}) .match-reasons`;
  recSels[`view${i}`] = `.club-grid > .club-card:nth-child(${i + 1}) a.btn`;
}
await shot(page, '04-recommendations', { sels: recSels });
await shot(page, '04-recommendations-full', { full: true, sels: recSels });
const topClubHref = await page.getAttribute('.club-grid > .club-card:nth-child(1) a.btn', 'href');
const topClubName = await page.textContent('.club-grid > .club-card:nth-child(1) h3');
console.log('top match', topClubName.trim(), topClubHref);

// Club detail: join, then save
await page.goto(BASE + topClubHref);
const clubSels = { h1: 'h1', join: 'form[action$="/join"] button', save: 'form[action$="/save"] button', actions: '.hero-actions', badges: '.pill-row' };
await shot(page, '05-club', { sels: clubSels });
await Promise.all([page.waitForNavigation(), page.click('form[action$="/join"] button')]);
await shot(page, '05-club-joined', { sels: { ...clubSels, flash: '.flashes', leave: 'form[action$="/leave"] button', claim: 'a[href$="/claim"]' } });
await Promise.all([page.waitForNavigation(), page.click('form[action$="/save"] button')]);
await shot(page, '05-club-saved', { sels: { ...clubSels, flash: '.flashes', claim: 'a[href$="/claim"]' } });

// Events and RSVP
await page.goto(BASE + '/events');
await tagText(page, 'a.ticket', 'Hack Night', 'hack');
await shot(page, '06-events', { sels: { hack: F('hack'), h1: 'h1' } });
await shot(page, '06-events-full', { full: true, sels: { hack: F('hack') } });
const hackHref = await page.getAttribute(F('hack'), 'href');
await page.goto(BASE + hackHref);
const evSels = { h1: 'h1', rsvp: '.event-rsvp-panel button', going: '.event-rsvp-panel h2', panel: '.event-rsvp-panel .panel', facts: '.event-facts' };
await shot(page, '06-event', { full: true, sels: evSels });
await Promise.all([page.waitForNavigation(), page.click('.event-rsvp-panel button')]);
await shot(page, '06-event-rsvpd', { full: true, sels: { ...evSels, flash: '.flashes' } });

// Directory
await page.goto(BASE + '/clubs');
await shot(page, '07-directory', { sels: { eyebrow: '.page-hero .eyebrow', h1: '.page-hero h1', search: 'input[name=search]', filters: '.filter-panel', grid: '.club-grid' } });
await shot(page, '07-directory-full', { full: true, sels: { eyebrow: '.page-hero .eyebrow' } });
await tagText(page, '.filter-panel .chip', 'Arts/Creative', 'artschip');
const dirSels = { eyebrow: '.page-hero .eyebrow', search: 'input[name=search]', searchBtn: '.directory-search button', artschip: F('artschip'), grid: '.club-grid', filters: '.filter-panel' };
await shot(page, '07-directory-tagged', { sels: dirSels });
await page.goto(BASE + '/clubs?category=Arts%2FCreative');
await tagText(page, '.filter-panel .chip', 'Arts/Creative', 'artschip');
await shot(page, '07-directory-category', { sels: dirSels });
await page.fill('input[name=search]', 'design');
await shot(page, '07-directory-typed', { sels: dirSels });
await Promise.all([page.waitForNavigation(), page.click('.directory-search button')]);
await tagText(page, '.filter-panel .chip', 'Arts/Creative', 'artschip');
await shot(page, '07-directory-search', { sels: { ...dirSels, card0: '.club-grid > *:nth-child(1)' } });

// Dashboard and calendar
await page.goto(BASE + '/dashboard');
await shot(page, '08-dashboard', { sels: { h1: 'h1, h2' } });
await shot(page, '08-dashboard-full', { full: true });
await page.goto(BASE + '/calendar');
await shot(page, '08-calendar', { sels: { h1: 'h1, h2' } });

// ---------- Officer side ----------
await page.goto(BASE + topClubHref + '/claim');
await page.fill('#message', 'I help run this club and would like to keep its listing and events up to date.');
await shot(page, '09-claim', { sels: { message: '#message', submit: 'main form button[type=submit]' } });
await Promise.all([page.waitForNavigation(), page.click('main form button[type=submit]')]);
await shot(page, '09-claim-pending', { sels: { flash: '.flashes', actions: '.hero-actions' } });

// Admin approves, in a separate browser session
{
  const admin = await newSession();
  const p = admin.page;
  await p.goto(BASE + '/login');
  await p.fill('input[name=email]', ADMIN.email);
  await p.fill('input[name=password]', ADMIN.password);
  await Promise.all([p.waitForNavigation(), p.click('main form button[type=submit]')]);
  await p.goto(BASE + '/admin/claims');
  await shot(p, '10-admin-claims', { sels: { approve: 'form[action*="/approve"] button', claim: '.claim-card, .panel' } });
  await Promise.all([p.waitForNavigation(), p.click('form[action*="/approve"] button')]);
  await shot(p, '10-admin-approved', { sels: { flash: '.flashes' } });
  await admin.ctx.close();
}

await page.goto(BASE + '/officer/');
await shot(page, '11-officer', { sels: { h2: 'h2', post: 'a[href$="/events/new"]', edit: 'a[href*="/edit"]', panel: '.panel' } });
const editHref = await page.getAttribute('a[href*="/club/"][href$="/edit"]', 'href');
const newHref = await page.getAttribute('a[href$="/events/new"]', 'href');
await page.goto(BASE + editHref);
await shot(page, '12-club-edit', { sels: { form: 'main form', description: '#description' } });
await shot(page, '12-club-edit-full', { full: true, sels: { form: 'main form' } });

await page.goto(BASE + newHref);
await page.fill('#name', 'Welcome meeting');
await page.fill('#description', 'Meet the officers, hear what the club is planning this quarter, and bring a friend.');
await page.selectOption('#weekday', 'Thursday');
await page.fill('#time', '18:30');
await page.fill('#location', 'HUB 214');
await page.fill('#capacity', '40');
await shot(page, '13-event-form', { sels: { form: 'main form', name: '#name', submit: 'main form button[type=submit]' } });
await shot(page, '13-event-form-full', { full: true, sels: { form: 'main form', name: '#name', submit: 'main form button[type=submit]' } });
await Promise.all([page.waitForNavigation(), page.click('main form button[type=submit]')]);
await page.evaluate(() => {
  const row = [...document.querySelectorAll('.data-table tr')].find((r) => r.textContent.includes('Welcome meeting'));
  if (row) row.setAttribute('data-film', 'newrow');
});
await shot(page, '14-officer-posted', { sels: { flash: '.flashes', table: '.data-table', newrow: F('newrow') } });
const attHref = await page.evaluate(() => {
  const row = [...document.querySelectorAll('.data-table tr')].find((r) => r.textContent.includes('Welcome meeting'));
  return row.querySelector('a[href$="/attendees"]').getAttribute('href');
});
const evId = attHref.match(/event\/(\d+)/)[1];

// Alex RSVPs to the event Alex posted, so the attendee list is a real, non-empty list.
await page.goto(BASE + `/event/${evId}`);
await Promise.all([page.waitForNavigation(), page.click('.event-rsvp-panel button')]);
await shot(page, '14-own-event', { sels: { h1: 'h1', panel: '.event-rsvp-panel .panel' } });
await page.goto(BASE + attHref);
await shot(page, '15-attendees', { sels: { table: '.data-table', h2: 'h2' } });

// Messages: Alex posts one officer note to the club thread
const thread = topClubHref.replace('/club/', '/messages/club/');
await page.goto(BASE + thread);
await page.fill('#body', 'Welcome meeting is posted for Thursday at 6:30 in HUB 214. RSVP so we can plan seats.');
await shot(page, '16-messages-typed', { sels: { body: '#body', send: '.message-composer button' } });
await Promise.all([page.waitForNavigation(), page.click('.message-composer button')]);
await shot(page, '16-messages', { sels: { thread: '.message-stream' } });

await ctx.close();
await browser.close();
fs.writeFileSync(path.join(OUT, 'boxes.json'), JSON.stringify({ topClub: { name: topClubName.trim(), href: topClubHref }, boxes }, null, 2));
console.log('done ->', OUT);
