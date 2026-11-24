import Link from "next/link";

export default function StoreHeader() {
  return (
    <header className="site-header">
      <div className="announcement">The Exomaerc store is opening soon</div>
      <div className="page-width header-inner">
        <Link className="wordmark" href="/" aria-label="Exomaerc home">
          Exomaerc<span aria-hidden="true">.</span>
        </Link>
        <nav className="store-nav" aria-label="Main navigation">
          <Link href="/#store-preview">Store preview</Link>
          <Link className="nav-account" href="/account">My account <span aria-hidden="true">↗</span></Link>
        </nav>
      </div>
    </header>
  );
}
