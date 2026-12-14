import { Beat, CaseHeader, Decision, Lead, NextCase, Note } from '../components/CaseShell';
import { useHead } from '../components/useHead';
import '../styles/artisan.css';

const img = (name: string) => `${import.meta.env.BASE_URL}images/${name}`;
const prototype = 'https://www.figma.com/proto/sHDOwDL5KibuqUGIvdLora/Prototyping-ArtisansCrafts?node-id=47-7&starting-point-node-id=47%3A7';

function Screen({ file, alt, caption, crop = false }: { file: string; alt: string; caption: string; crop?: boolean }) {
  return <figure className={`artisan-screen${crop ? ' artisan-screen-crop' : ''}`}>
    <a href={img(file)} target="_blank" rel="noopener noreferrer" aria-label={`Open full screen: ${alt}`}>
      <span className="artisan-browser" aria-hidden="true"><i /><i /><i /><span>ArtisanCrafts · Figma prototype</span></span>
      <img src={img(file)} alt={alt} loading="lazy" decoding="async" />
    </a>
    <figcaption>{caption}</figcaption>
  </figure>;
}

export default function ArtisanCrafts() {
  useHead('ArtisanCrafts · Ujjawal Agrawal', 'An IBM UX Design Capstone project exploring trust, maker stories and a clear path to checkout for a handmade marketplace.');
  return <article className="cs gutter artisan-case">
    <CaseHeader slug="artisancrafts" lede="A handmade marketplace I designed end to end in Figma, built so buying from a maker online still feels personal."
      meta={[
        { k: 'Role', v: 'Designed it end to end: research, persona, journey map, information architecture, hi-fi prototype' },
        { k: 'Timeline', v: 'Spring 2026, IBM UX Design Capstone' },
        { k: 'Tools', v: 'Figma' },
        { k: 'Status', v: 'Course concept · not a launched store' },
      ]}>
      <Screen file="artisan-cover.webp" alt="The ArtisanCrafts homepage, with handmade product categories and maker stories" caption="The homepage, from the Figma prototype." crop />
    </CaseHeader>

    <Beat n={1} kicker="The problem" title="Online, a handmade object looks like any other product. The maker and the craft get lost.">
      <Lead>
        The IBM brief was a fictional handmade business moving past pop-ups and social media. It needed a store that
        sells and still keeps the personal connection of buying from a maker.
      </Lead>
    </Beat>

    <Beat n={2} kicker="How I approached it" title="I designed around three buyer questions: what is it, who made it, can I trust it?">
      <Lead>
        I ran a competitive analysis and mapped the journey of a gift-buyer persona, then planned the information
        architecture and built high-fidelity screens.
      </Lead>
      <div>
        <div className="artisan-persona"><div className="artisan-persona-mark" aria-hidden="true">O.</div><div><span className="artisan-kicker">Design persona</span><h3>Olivia Carter</h3><p>34 · Portland, Oregon · Conscious gift buyer</p><blockquote>Meaningful, sustainable, and trustworthy.</blockquote></div></div>
        <Note>Olivia is a fictional persona, not an interviewed participant.</Note>
      </div>
    </Beat>

    <Beat n={3} kicker="Decision 1" title="I put the maker’s story on the product page, right beside the buy button.">
      <Decision
        question="Where should the maker and the materials live?"
        options={[
          { name: 'A separate brand page', note: 'The story sits one click away from the decision.' },
          { name: 'The product page', note: 'Maker, materials and process next to price, shipping and returns.', chosen: true },
        ]}
        because="That page is where the buyer decides, so I tried to answer their questions there, before they become reasons to leave."
      />
      <div>
        <Screen file="artisan-product.webp" alt="Ceramic bowl product page showing price, maker Maya Chen, materials, dimensions and craft process" caption="Product page for a ceramic bowl." crop />
        <p className="beat-note" style={{ marginTop: '1.25rem' }}>Ratings, prices, maker bios and sustainability labels are illustrative. A real store would need to verify them.</p>
      </div>
    </Beat>

    <Beat n={4} kicker="Decision 2" title="Stories make a page longer, so I put categories first on the homepage.">
      <Lead>
        People can shop a category, browse featured objects or meet an artisan. Someone who knows what they want can
        start shopping without reading every section.
      </Lead>
      <Screen file="artisan-home.webp" alt="The full ArtisanCrafts homepage with categories, featured products, artisans and sustainability information" caption="The full homepage." crop />
    </Beat>

    <Beat n={5} kicker="Outcome" title="The result is a clickable journey from homepage to order confirmation.">
      <Lead>
        <p>
          It also covers cart, checkout, shipping, returns, contact, account and sustainability pages. No shoppers have
          used it yet, so there is no conversion data. <a href={prototype} target="_blank" rel="noopener noreferrer">Walk through the prototype<span aria-hidden="true"> ↗</span><span className="sr-only"> (opens in a new tab)</span></a>
        </p>
      </Lead>
      <Screen file="artisan-checkout.webp" alt="ArtisanCrafts checkout screen with contact details, shipping and order summary" caption="Checkout." crop />
    </Beat>

    <Beat n={6} kicker="What I learned" title="A persona can point a design in a direction. Only shoppers can confirm it.">
      <Lead>
        So my next step is a study, not more screens: ask gift buyers to choose a gift, judge its sourcing, and explain
        the total before they check out.
      </Lead>
    </Beat>

    <NextCase slug="artisancrafts" />
  </article>;
}
