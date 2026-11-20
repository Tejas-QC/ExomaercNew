import Link from "next/link";

const launchFeatures = [
  { title: "Find what fits", text: "Browse by category and compare the details that matter to you." },
  { title: "Save your addresses", text: "Keep Home, Office, and other delivery addresses together." },
  { title: "Keep track of orders", text: "Find your orders and delivery updates in your account." },
];

export default function HomePage() {
  return (
    <div className="storefront">
      <header className="site-header page-width">
        <Link className="wordmark" href="/" aria-label="Exomaerc home">
          <span className="wordmark-icon" aria-hidden="true">E</span>
          Exomaerc
        </Link>
        <nav aria-label="Main navigation">
          <a className="nav-link" href="#store-preview">Store preview</a>
        </nav>
      </header>

      <main id="main-content">
        <section className="hero page-width" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-eyebrow">Online store opening soon</p>
            <h1 id="hero-title">Good finds.<br />Easier shopping.</h1>
            <p className="hero-description">
              We’re building a store where it’s easy to find what you need, save where it goes, and keep track of what you ordered.
            </p>
            <a className="hero-link" href="#store-preview">See what’s coming <span aria-hidden="true">↓</span></a>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="hero-orbit hero-orbit-outer" />
            <div className="hero-orbit hero-orbit-inner" />
            <div className="hero-mark">E</div>
          </div>
        </section>

        <section id="store-preview" className="preview page-width" aria-labelledby="preview-title">
          <h2 id="preview-title">What to expect at launch</h2>
          <ul className="feature-grid">
            {launchFeatures.map(({ title, text }) => (
              <li key={title} className="feature">
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer className="site-footer page-width">Exomaerc</footer>
    </div>
  );
}
