"use client";

import { gql } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

const CURRENCIES = gql`query StoreCurrencies { pricingCurrencies { code } }`;
const changed = "exomaerc-currency-change";

function subscribe(callback: () => void) {
  window.addEventListener(changed, callback);
  return () => {
    window.removeEventListener(changed, callback);
  };
}
function snapshot() {
  return document.cookie.match(/(?:^|;\s*)storeDisplayCurrency=([A-Z]{3})(?:;|$)/)?.[1] ?? "";
}

export function useStoreCurrency() {
  const { data } = useQuery<{ pricingCurrencies: { code: string }[] }>(CURRENCIES);
  const preference = useSyncExternalStore(subscribe, snapshot, () => "");
  const codes = data?.pricingCurrencies.map(({ code }) => code) ?? [];
  return { codes, currency: codes.includes(preference) ? preference : undefined };
}

export default function StoreCurrency() {
  const router = useRouter();
  const { codes, currency } = useStoreCurrency();
  if (codes.length < 2) return null;

  return <select aria-label="Store currency" value={currency ?? ""}
    className="rounded-md border border-current bg-transparent px-2 py-1 text-sm"
    onChange={(event) => {
      const code = event.target.value;
      document.cookie = `storeDisplayCurrency=${code}; Path=/; Max-Age=${code ? 31536000 : 0}; SameSite=Lax`;
      window.dispatchEvent(new Event(changed));
      router.refresh();
    }}>
    <option value="">Store default</option>
    {codes.map((code) => <option key={code} value={code}>{code}</option>)}
  </select>;
}
