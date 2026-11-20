import type { Metadata } from "next";
import StoreHeader from "../../../components/layout/StoreHeader";
import AccountPage, { type AccountView } from "./AccountPage";

export const metadata: Metadata = {
  title: "My Account | Exomaerc",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Page({ searchParams }: {
  searchParams: Promise<{ view?: string | string[]; token?: string | string[]; status?: string | string[] }>;
}) {
  const query = await searchParams;
  const views: AccountView[] = ["login", "register", "verify", "forgot", "reset"];
  const view = views.find((value) => value === query.view) ?? "login";
  const token = typeof query.token === "string" ? query.token : "";
  const status = typeof query.status === "string" ? query.status : "";

  return (
    <div className="storefront">
      <StoreHeader />
      <AccountPage key={`${view}:${token}`} view={view} token={token} status={status} />
      <footer className="site-footer page-width">Exomaerc</footer>
    </div>
  );
}
