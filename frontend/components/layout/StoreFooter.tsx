"use client";

import Link from "next/link";
import { useCustomerSession } from "../../hooks/useCustomerSession";
import StoreIcon from "./StoreIcon";

export default function StoreFooter() {
  const { customer, loading } = useCustomerSession();

  return (
    <footer className="site-footer">
      <div className="page-width footer-inner">
        <div className="footer-brand">
          <Link className="wordmark" href="/" aria-label="Exomaerc home">
            Exomaerc<span aria-hidden="true">.</span>
          </Link>
          <p>Better finds for every day.</p>
        </div>
        <nav className="footer-nav" aria-label="Footer">
          <div>
            <h2><StoreIcon name="home" /> Store</h2>
            <ul><li><Link href="/shop">Shop all</Link></li><li><Link href="/archive">Collections</Link></li><li><Link href="/cart">Cart</Link></li></ul>
          </div>
          <div>
            <h2><StoreIcon name="account" /> Your account</h2>
            <ul>
              <li><Link href={customer ? "/account" : "/login"}>{loading ? "Account" : customer ? "My account" : "Login"}</Link></li>
              {!loading && !customer && <li><Link href="/register">Create an account</Link></li>}
            </ul>
          </div>
          <div>
            <h2><StoreIcon name="help" /> Customer help</h2>
            <ul>
              <li><Link href="/forgot-password">Reset your password</Link></li>
              <li><Link href="/verify-email">Resend verification</Link></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="page-width footer-bottom">
        <small>© {new Date().getUTCFullYear()} Exomaerc</small>
      </div>
    </footer>
  );
}
