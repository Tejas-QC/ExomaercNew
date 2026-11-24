import type { Metadata } from "next";
import AccountPage from "./AccountPage";

export const metadata: Metadata = {
  title: "My Account | Exomaerc",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function MyAccountPage() {
  return <AccountPage view="account" />;
}
