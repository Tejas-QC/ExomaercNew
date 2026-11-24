import type { Metadata } from "next";
import AccountPage from "../../account/AccountPage";

export const metadata: Metadata = { title: "Register | Exomaerc" };

export default function RegisterPage() {
  return <AccountPage view="register" />;
}
