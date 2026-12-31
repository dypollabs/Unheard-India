const focusAreas = [
  {
    number: "01",
    title: "Cases awaiting justice",
    description:
      "Follow significant matters that remain before the courts or are awaiting a final outcome.",
  },
  {
    number: "02",
    title: "Unresolved cases",
    description:
      "Document cases where key questions remain unanswered or investigations are ongoing.",
  },
  {
    number: "03",
    title: "Public submissions",
    description:
      "Give people a structured way to bring potentially important cases and reliable sources to our attention.",
  },
];

export default function HomePage() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Unheard India home">
          <span className="brand-mark">UI</span>
          <span>UNHEARD <strong>INDIA</strong></span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#mission">Our mission</a>
          <a href="#focus">What we document</a>
          <a className="nav-cta" href="#standards">
            Submissions opening soon <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> AN INDEPENDENT PUBLIC-INTEREST PROJECT</p>
          <h1>Some stories<br />must not be <em>forgotten.</em></h1>
          <p className="hero-description">
            A growing public record of significant cases across India — the facts,
            the timelines, the unanswered questions, and the pursuit of justice.
          </p>
          <div className="hero-actions">
            <a className="button button-dark" href="#focus">Explore our mission <span aria-hidden="true">→</span></a>
            <a className="text-link" href="#standards">Our editorial standards</a>
          </div>
        </div>
        <div className="hero-aside" aria-label="Platform principle">
          <div className="quote-mark">“</div>
          <p>Every case deserves careful documentation. Every claim deserves scrutiny.</p>
          <span>FACTS FIRST · PEOPLE ALWAYS</span>
        </div>
        <div className="hero-bottomline">
          <span>DOCUMENTING WHAT MATTERS</span>
          <span>INDIA · PUBLIC RECORD · ACCOUNTABILITY</span>
        </div>
      </section>

      <section className="intro section-wrap" id="mission">
        <div className="section-kicker">01 / THE PURPOSE</div>
        <div className="intro-content">
          <h2>Making space for the cases and voices that deserve <em>attention.</em></h2>
          <p>
            Unheard India aims to make important case information easier to find,
            understand, and follow. We intend to distinguish verified facts from
            allegations, record changes over time, and link readers to credible sources.
          </p>
        </div>
      </section>

      <section className="focus-section" id="focus">
        <div className="section-wrap">
          <div className="section-heading">
            <div>
              <div className="section-kicker">02 / OUR COVERAGE</div>
              <h2>What we aim to <em>document.</em></h2>
            </div>
            <p>Clear records. Responsible context. No premature conclusions.</p>
          </div>
          <div className="focus-grid">
            {focusAreas.map((item) => (
              <article className="focus-card" key={item.number}>
                <span className="card-number">{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className="card-arrow" aria-hidden="true">↗</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="standards section-wrap" id="standards">
        <div className="section-kicker">03 / OUR COMMITMENT</div>
        <div className="standards-content">
          <h2>Responsible reporting is <em>non-negotiable.</em></h2>
          <p>
            A case being submitted does not make its claims true. Before publication,
            information must be reviewed and, where possible, supported by reliable
            public records or credible reporting. Allegations, court observations,
            orders, and final judgments must be clearly distinguished.
          </p>
          <p className="notice">This starter site is a demonstration. It does not yet accept or publish submissions or comments.</p>
        </div>
      </section>

      <footer className="site-footer">
        <a className="brand footer-brand" href="#top">
          <span className="brand-mark">UI</span>
          <span>UNHEARD <strong>INDIA</strong></span>
        </a>
        <p>Some stories must not be forgotten.</p>
        <span className="copyright">© {new Date().getFullYear()} Unheard India · Independent project</span>
      </footer>
    </main>
  );
}
