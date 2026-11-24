"use client";

import Link from "next/link";
import { useCustomerSession } from "../../components/Providers/CustomerSession";

export function HeroAccountLink() {
  const { customer, loading } = useCustomerSession();
  return (
    <Link className="store-button" href={customer ? "/account" : loading ? "/login" : "/register"}>
      {loading ? "Account" : customer ? "My account" : "Create an account"} <span aria-hidden="true">↗</span>
    </Link>
  );
}

export function HomeAccountLinks() {
  const { customer, loading } = useCustomerSession();
  return (
    <div className="preview-links">
      {!loading && !customer && (
        <Link href="/register">
          <span><strong>New to Exomaerc?</strong><span>Create a customer account</span></span>
          <span className="preview-arrow" aria-hidden="true">↗</span>
        </Link>
      )}
      <Link href={customer ? "/account" : "/login"}>
        <span>
          <strong>{loading ? "Account" : customer ? "My account" : "Already have an account?"}</strong>
          <span>Manage your profile and addresses</span>
        </span>
        <span className="preview-arrow" aria-hidden="true">↗</span>
      </Link>
    </div>
  );
}
