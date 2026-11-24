import type { Metadata } from "next";
import AccountPage from "../../account/AccountPage";

export const metadata: Metadata = { title: "Reset password | Exomaerc" };

export default async function ResetPasswordPage({ searchParams }: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  return <AccountPage view="reset" token={typeof token === "string" ? token : ""} />;
}
