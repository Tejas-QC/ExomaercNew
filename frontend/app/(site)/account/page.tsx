import type { Metadata } from "next";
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

  return <AccountPage key={`${view}:${token}`} view={view} token={token} status={status} />;
}
