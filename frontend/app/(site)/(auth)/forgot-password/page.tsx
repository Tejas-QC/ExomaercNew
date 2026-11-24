import type { Metadata } from "next";
import AccountPage from "../../account/AccountPage";

export const metadata: Metadata = { title: "Forgot password | Exomaerc" };

export default function ForgotPasswordPage() {
  return <AccountPage view="forgot" />;
}
