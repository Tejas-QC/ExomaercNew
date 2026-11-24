"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCustomerSession } from "../Providers/CustomerSession";
import StoreIcon from "./StoreIcon";

export default function StoreHeader() {
  const pathname = usePathname();
  const { customer, loading } = useCustomerSession();

  return (
    <header className="site-header">
      <div className="announcement">The Exomaerc store is opening soon</div>
      <div className="page-width header-inner">
        <Link className="wordmark" href="/" aria-label="Exomaerc home">
          Exomaerc<span aria-hidden="true">.</span>
        </Link>
        <nav className="store-nav" aria-label="Main navigation">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
            <StoreIcon name="home" /> Home
          </Link>
          <Link className="nav-account" href="/account" aria-current={pathname === "/account" ? "page" : undefined}>
            <StoreIcon name="account" /> {loading ? "Account" : customer ? "My account" : "Login"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
