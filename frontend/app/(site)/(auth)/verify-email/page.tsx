import type { Metadata } from "next";
import AccountPage from "../../account/AccountPage";

export const metadata: Metadata = { title: "Verify email | Exomaerc" };

export default async function VerifyEmailPage({ searchParams }: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return <AccountPage view="verify" token={typeof token === "string" ? token : ""} />;
}
