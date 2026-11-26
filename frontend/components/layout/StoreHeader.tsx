"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCustomerSession } from "../../hooks/useCustomerSession";
import StoreIcon from "./StoreIcon";
import StoreCurrency from "./StoreCurrency";

export default function StoreHeader() {
  const pathname = usePathname();
  const { customer, loading } = useCustomerSession();

  const accountHref = customer ? "/account" : "/login";

  return (
    <header className="site-header">
      <div className="announcement">Exomaerc online store</div>
      <div className="page-width header-inner">
        <Link className="wordmark" href="/" aria-label="Exomaerc home">
          Exomaerc<span aria-hidden="true">.</span>
        </Link>
        <nav className="store-nav" aria-label="Main navigation">
          <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
            <StoreIcon name="home" /> Home
          </Link>
          <Link href="/shop" aria-current={pathname === "/shop" ? "page" : undefined}>Shop</Link>
          <Link href="/cart" aria-current={pathname === "/cart" ? "page" : undefined}>Cart</Link>
          <StoreCurrency />
          <Link className="nav-account" href={accountHref} aria-current={pathname === accountHref ? "page" : undefined}>
            <StoreIcon name="account" /> {loading ? "Account" : customer ? "My account" : "Login"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
