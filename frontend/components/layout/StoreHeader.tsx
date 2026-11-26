"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCustomerSession } from "../../hooks/useCustomerSession";
import { useOpenCart } from "../store/CartDrawer";
import StoreIcon from "./StoreIcon";
import StoreCurrency from "./StoreCurrency";

export default function StoreHeader() {
  const pathname = usePathname();
  const { customer, loading } = useCustomerSession();
  const openCart = useOpenCart();
  const accountHref = customer ? "/account" : "/login";
  return <header className="site-header">
    <div className="page-width header-inner">
      <Link className="wordmark" href="/" aria-label="Exomaerc home">Exomaerc<span aria-hidden="true">.</span></Link>
      <form className="header-search" action="/shop" role="search">
        <StoreIcon name="search" />
        <input type="search" name="q" aria-label="Search products" placeholder="Search products…" maxLength={160} />
        <button type="submit" aria-label="Submit search">↗</button>
      </form>
      <div className="store-nav header-actions">
        <StoreCurrency />
        <Link className="nav-account" href={accountHref} aria-current={pathname === accountHref ? "page" : undefined}>
          <StoreIcon name="account" /> <span>{loading ? "Account" : customer ? "Account" : "Sign in"}</span>
        </Link>
        <button className="header-bag" type="button" aria-haspopup="dialog" onClick={openCart}><StoreIcon name="bag" /> Bag</button>
      </div>
    </div>
    <div className="header-menu">
      <nav className="page-width store-nav" aria-label="Main navigation">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>Home</Link>
        <Link href="/shop" aria-current={pathname === "/shop" ? "page" : undefined}>Shop all</Link>
        <Link href="/archive" aria-current={pathname === "/archive" ? "page" : undefined}>Collections</Link>
      </nav>
    </div>
  </header>;
}
