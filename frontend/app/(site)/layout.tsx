import Link from "next/link";
import type { ReactNode } from "react";
import StoreHeader from "../../components/layout/StoreHeader";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="storefront">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <StoreHeader />
      {children}
      <footer className="site-footer">
        <div className="page-width footer-inner">
          <Link className="wordmark" href="/" aria-label="Exomaerc home">Exomaerc<span aria-hidden="true">.</span></Link>
          <nav aria-label="Footer">
            <Link href="/#store-preview">Store preview</Link>
            <Link href="/account">My account</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
