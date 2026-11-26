"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useSyncExternalStore } from "react";

const CURRENCIES = gql`query StoreCurrencies { pricingCurrencies { code } }`;
const key = "exomaerc.store.currency";
const changed = "exomaerc-currency-change";
const base = "USD";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(changed, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(changed, callback);
  };
}
function snapshot() {
  try { return localStorage.getItem(key) ?? base; } catch { return base; }
}

export default function StoreCurrency() {
  const { data } = useQuery<{ pricingCurrencies: { code: string }[] }>(CURRENCIES);
  const preference = useSyncExternalStore(subscribe, snapshot, () => base);
  const codes = data?.pricingCurrencies.map(({ code }) => code) ?? [];
  if (codes.length < 2) return null;

  return <select aria-label="Store currency" value={codes.includes(preference) ? preference : base}
    className="rounded-md border border-current bg-transparent px-2 py-1 text-sm"
    onChange={(event) => {
      try {
        localStorage.setItem(key, event.target.value);
        window.dispatchEvent(new Event(changed));
      } catch { /* The browser may block storage. */ }
    }}>
    {codes.map((code) => <option key={code} value={code}>{code}</option>)}
  </select>;
}
