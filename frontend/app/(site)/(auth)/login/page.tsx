import type { Metadata } from "next";
import AccountPage from "../../account/AccountPage";

export const metadata: Metadata = { title: "Login | Exomaerc" };

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ status?: string | string[] }>;
}) {
  const { status } = await searchParams;
  const loginStatus = typeof status === "string" ? status : "";
  return <AccountPage key={loginStatus} view="login" status={loginStatus} />;
}
