import { Block, CaseHeader, NextCase, Reflection } from '../components/CaseShell';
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
    <CaseHeader slug="artisancrafts" lede="A more human way to shop handmade."
      meta={[
        { k: 'Context', v: 'IBM UX Design Capstone · Spring 2026' },
        { k: 'Focus', v: 'Product discovery, trust and checkout' },
        { k: 'Deliverable', v: 'Interactive Figma marketplace prototype' },
        { k: 'Status', v: 'Course concept · not a launched store' },
      ]} />

    <div className="artisan-cover rv">
      <div className="artisan-cover-copy"><span className="artisan-kicker">Crafted with care.</span><h2>Behind every object,<br /><em>a person.</em></h2><p>Bringing the maker, the material and the meaning into the buying experience.</p><a href={prototype} target="_blank" rel="noopener noreferrer">Explore the prototype</a></div>
      <div className="artisan-cover-screen"><img src={img('artisan-cover.webp')} width={1280} height={1640} alt="The ArtisanCrafts homepage, with handmade product categories and maker stories" /></div>
      <span className="artisan-cover-label">ArtisanCrafts / A marketplace for meaningful objects</span>
    </div>

    <dl className="case-summary rv" aria-label="Project at a glance">
      <div><dt>The problem</dt><dd>Buying handmade online can hide the details that make an object worth choosing: its maker, materials and process.</dd></div>
      <div><dt>My role</dt><dd>I designed it end to end for the course: research, a persona, journey mapping, information architecture and a high-fidelity Figma prototype.</dd></div>
      <div><dt>The central decision</dt><dd>Put maker and product details on the product page, beside the buy button, rather than on a separate brand page, then carry that clarity through checkout.</dd></div>
      <div><dt>The result</dt><dd>A connected Figma concept covering discovery, product detail, cart, checkout and supporting information. Usability and business impact remain to be validated.</dd></div>
    </dl>

    <nav className="artisan-nav" aria-label="Case study sections"><a href="#section-01">The brief</a><a href="#section-02">The buyer</a><a href="#section-03">Discovery</a><a href="#section-04">Trust</a><a href="#section-05">Checkout</a><a href="#section-06">Next steps</a></nav>

    <Block n="01" title="Make the craft visible">
      <div className="prose"><p>The IBM course brief introduced a fictional handmade business moving beyond pop-ups and social media. The challenge was to create a storefront that could support discovery and purchasing while preserving the personal connection of buying directly from a maker.</p><p>The problem I set out to solve: online, a handmade object can look like any other product, because the maker, materials and process are easy to lose. I framed the experience around three questions a buyer asks: What is this object? Who made it? Can I feel confident buying it?</p></div>
      <div className="artisan-principles"><div><span>01 / Discover</span><h3>Find something meaningful.</h3><p>Let categories and collections offer a starting point.</p></div><div><span>02 / Understand</span><h3>See the hands behind it.</h3><p>Make materials, process and maker information easy to find.</p></div><div><span>03 / Decide</span><h3>Buy with clarity.</h3><p>Keep price, delivery and order details close to the action.</p></div></div>
      <p className="artisan-note">An independent course project using an IBM learning brief. The store, makers and product data are prototype content.</p>
    </Block>

    <Block n="02" title="Design for a thoughtful gift buyer">
      <div className="artisan-persona"><div className="artisan-persona-mark" aria-hidden="true">O.</div><div><span className="artisan-kicker">Design persona</span><h3>Olivia Carter</h3><p>34 · Portland, Oregon · Conscious gift buyer</p><blockquote>Meaningful, sustainable, and trustworthy.</blockquote><p>The persona in the project focuses on a buyer looking for a thoughtful gift, with enough detail to judge quality and sourcing before committing.</p></div></div>
      <div className="prose"><p>This persona served as a design lens. It led to a working hypothesis: showing the person and process behind a product could help a buyer evaluate its meaning and value.</p><p>Alongside the persona I ran a competitive analysis and mapped the buyer's journey, then planned the information architecture and built high-fidelity screens in Figma. The next three sections follow that journey in order: finding something, judging it, and buying it.</p></div>
      <p className="artisan-note">Olivia is a fictional design persona, not an interviewed participant. The hypothesis needs testing with prospective shoppers.</p>
    </Block>

    <Block n="03" title="Give discovery more than one doorway">
      <div className="prose"><p>Finding something comes first. The homepage starts with a clear proposition, then gives people several ways in: shop a category, browse featured objects, or meet an artisan. Someone shopping for a specific item can move directly into products; someone browsing for inspiration can follow a story.</p></div>
      <Screen file="artisan-home.webp" alt="The full ArtisanCrafts homepage with categories, featured products, artisans and sustainability information" caption="Actual Figma screen. Categories support direct browsing; maker and sourcing sections add context as the visitor explores." crop />
      <div className="case-decision"><span className="artisan-kicker">The trade-off</span><h3>A story should open a path.</h3><p>Editorial content can create connection, but it also adds page length. Product categories appear early so visitors can start shopping without reading every section.</p></div>
    </Block>

    <Block n="04" title="Put the proof beside the product">
      <div className="prose"><p>Once a buyer finds something, they need a reason to trust it. This is the central decision of the project. The product page brings the purchase decision and its supporting information together. The ceramic bowl screen includes material and process details, a maker identity, and an artisan section alongside the product imagery.</p><p>Shipping, returns and checkout cues sit close to the primary action. This is a design attempt to answer practical questions before they become reasons to leave.</p></div>
      <Screen file="artisan-product.webp" alt="Ceramic bowl product page showing price, maker Maya Chen, materials, dimensions and craft process" caption="Actual Figma product detail. Maker identity and product specifications are part of the shopping flow, rather than hidden on a separate brand page." />
      <div className="artisan-decision-pair"><div><span className="artisan-kicker">Human context</span><h3>Who made this?</h3><p>A named artisan and a dedicated story section connect an item to its maker.</p></div><div><span className="artisan-kicker">Practical context</span><h3>What am I buying?</h3><p>Materials, dimensions, process and purchase policies support comparison.</p></div></div>
      <p className="artisan-note">Ratings, prices, maker biographies and sustainability labels shown in the prototype are illustrative. A real marketplace would need evidence and verification behind these claims.</p>
    </Block>

    <Block n="05" title="Keep the last step understandable">
      <div className="prose"><p>The prototype extends beyond the storefront into cart, checkout and order confirmation. Supporting destinations cover shipping and returns, contact, account and sustainability information, so the purchase journey has somewhere to go when a question comes up.</p><p>One visual system runs from storefront to confirmation: forest and sage greens on warm paper, expressive serif titles and quiet, readable interface text.</p></div>
      <ol className="artisan-flow" aria-label="Primary purchase path"><li><span>01</span>Discover</li><li><span>02</span>Inspect</li><li><span>03</span>Review cart</li><li><span>04</span>Checkout</li><li><span>05</span>Confirm</li></ol>
      <Screen file="artisan-checkout.webp" alt="ArtisanCrafts checkout screen with contact details, shipping and order summary" caption="Actual Figma checkout. The next evaluation should check whether shoppers understand the information required and the total cost before placing an order." />
      <div className="artisan-palette"><div><span style={{ background: '#2d4636' }} /><p>Forest</p></div><div><span style={{ background: '#91a18b' }} /><p>Sage</p></div><div><span style={{ background: '#f6f3ec' }} /><p>Warm paper</p></div><div className="artisan-type"><b>Aa</b><p>Expressive serif titles.<br />Quiet, readable interface text.</p></div></div>
    </Block>

    <Block n="06" title="A complete concept. Clear next questions.">
      <div className="prose"><p>The deliverable is a connected marketplace prototype, not evidence of a conversion lift or a launched business. The design makes its main hypothesis tangible: product details and maker stories can work together to support a confident choice.</p><p>The next step is a task-based usability study with prospective handmade-gift buyers. I would ask them to choose a gift, evaluate its sourcing, and explain the order total before checking out.</p></div>
      <div className="artisan-validation"><div><h3>Can people find a suitable gift?</h3><p>Observe browsing paths, missed categories and points where shoppers need assistance.</p></div><div><h3>Do the trust cues answer real questions?</h3><p>Ask which information influenced their choice and what evidence still feels absent.</p></div><div><h3>Is the purchase flow clear?</h3><p>Check comprehension of shipping, returns and total cost; review form labels, focus order and contrast.</p></div></div>
      <a className="artisan-prototype-link" href={prototype} target="_blank" rel="noopener noreferrer">Walk through the Figma prototype</a>
    </Block>

    <Reflection>For a handmade marketplace, the story is part of the product information. The useful design question is where that story helps someone make a decision. This capstone gave me a complete journey to examine, and it showed me the limit of a persona: it can point a design in a direction, but only shoppers can confirm it. That is why the next step is a study, not more screens.</Reflection>
    <NextCase slug="artisancrafts" />
  </article>;
}
