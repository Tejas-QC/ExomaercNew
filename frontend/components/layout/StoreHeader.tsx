import Link from "next/link";

export default function StoreHeader() {
  return (
    <header className="site-header page-width">
      <Link className="wordmark" href="/" aria-label="Exomaerc home">
        <span className="wordmark-icon" aria-hidden="true">E</span>
        Exomaerc
      </Link>
      <nav className="store-nav" aria-label="Main navigation">
        <Link className="nav-link" href="/#store-preview">Store preview</Link>
        <Link className="nav-account" href="/account">My Account</Link>
      </nav>
    </header>
  );
}
