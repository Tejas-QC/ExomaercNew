"use client";

import { useApolloClient } from "@apollo/client/react";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CUSTOMER_FORGOT, CUSTOMER_LOGIN, CUSTOMER_LOGOUT, CUSTOMER_ME, CUSTOMER_REFRESH, CUSTOMER_REGISTER,
  CUSTOMER_REQUEST_VERIFICATION, CUSTOMER_RESET, CUSTOMER_VERIFY,
} from "../../../graphql/customer/accountOperations";
import AccountDetails, { type CustomerAccount } from "./AccountDetails";

export type AccountView = "login" | "register" | "verify" | "forgot" | "reset";

const headings = {
  login: ["Welcome back", "Sign in to manage your profile and saved delivery addresses."],
  register: ["Create your account", "Save delivery addresses and get ready to shop."],
  verify: ["Verify your email", "Confirm your email address to activate your account."],
  forgot: ["Forgot your password?", "Enter your email to request a password reset link."],
  reset: ["Choose a new password", "Use at least 12 characters."],
} as const;

export function accountError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

export default function AccountPage({ view, token, status }: { view: AccountView; token: string; status: string }) {
  const client = useApolloClient();
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerAccount | null>(null);
  const [loading, setLoading] = useState(view === "login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(status === "verified" ? "Email verified. You can sign in now." :
    status === "reset" ? "Password updated. Sign in with your new password." : "");

  useEffect(() => {
    if (view !== "login") return;
    let active = true;
    async function load() {
      try {
        let result = await client.query<{ customerMe: CustomerAccount | null }>({ query: CUSTOMER_ME, fetchPolicy: "no-cache" });
        if (!result.data?.customerMe) {
          const refreshed = await client.mutate<{ customerRefresh: boolean }>({ mutation: CUSTOMER_REFRESH });
          if (refreshed.data?.customerRefresh) {
            result = await client.query<{ customerMe: CustomerAccount | null }>({ query: CUSTOMER_ME, fetchPolicy: "no-cache" });
          }
        }
        if (active) setCustomer(result.data?.customerMe ?? null);
      } catch (err) {
        if (active) setError(accountError(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [client, view]);

  async function reloadCustomer() {
    const result = await client.query<{ customerMe: CustomerAccount | null }>({ query: CUSTOMER_ME, fetchPolicy: "no-cache" });
    setCustomer(result.data?.customerMe ?? null);
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await client.mutate({ mutation: CUSTOMER_LOGOUT });
      await client.clearStore();
      setCustomer(null);
      setNotice("You signed out.");
    } catch (err) {
      setError(accountError(err));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setError("");
    setNotice("");
    try {
      switch (view) {
        case "login":
          await client.mutate({ mutation: CUSTOMER_LOGIN, variables: { email, password } });
          await reloadCustomer();
          break;
        case "register":
          await client.mutate({ mutation: CUSTOMER_REGISTER, variables: {
            input: { email, password, firstName: String(form.get("firstName")), lastName: String(form.get("lastName")) },
          } });
          setNotice("If your account needs verification, check your inbox for a link.");
          break;
        case "verify":
          if (token) {
            await client.mutate({ mutation: CUSTOMER_VERIFY, variables: { token, password } });
            router.replace("/account?status=verified");
          } else {
            await client.mutate({ mutation: CUSTOMER_REQUEST_VERIFICATION, variables: { email } });
            setNotice("If your account needs verification, check your inbox for a link.");
          }
          break;
        case "forgot":
          await client.mutate({ mutation: CUSTOMER_FORGOT, variables: { email } });
          setNotice("If a verified account matches that email, you’ll receive a reset link.");
          break;
        case "reset":
          if (password !== form.get("confirm")) {
            setError("The passwords don’t match.");
            break;
          }
          await client.mutate({ mutation: CUSTOMER_RESET, variables: { token, password } });
          router.replace("/account?status=reset");
          break;
      }
    } catch (err) {
      setError(accountError(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="account-main page-width"><p role="status">Loading your account…</p></main>;
  if (customer && view === "login") {
    return <AccountDetails customer={customer} onRefresh={reloadCustomer} onSignOut={signOut} signingOut={busy} signOutError={error} />;
  }

  const [heading, description] = headings[view];
  const needsEmail = view !== "reset" && (view !== "verify" || !token);
  const verifying = view === "verify" && Boolean(token);
  const needsPassword = view === "login" || view === "register" || view === "reset" || verifying;

  return (
    <main className="account-main page-width">
      <div className="auth-layout">
        <div className="auth-brand">
          <p>Exomaerc</p>
          <h2>Your shopping, in one place.</h2>
          <p>Save Home, Office, or wherever you’d like your order to go.</p>
        </div>
        <section className="auth-panel" aria-labelledby="account-title">
          <h1 id="account-title">{heading}</h1>
          <p className="account-muted">{verifying ? "Enter your account password to finish verifying your email." : description}</p>
          {notice && <p className="account-notice" role="status">{notice}</p>}
          {error && <p className="account-error" role="alert">{error}</p>}
          {view === "reset" && !token ? (
            <p className="account-notice">Open a reset link from your email, or <Link href="/account?view=forgot">request a new one</Link>.</p>
          ) : (
            <form className="account-form" onSubmit={submit}>
              {view === "register" && (
                <div className="account-fields">
                  <label>First name<input name="firstName" autoComplete="given-name" required maxLength={100} /></label>
                  <label>Last name<input name="lastName" autoComplete="family-name" required maxLength={100} /></label>
                </div>
              )}
              {needsEmail && <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>}
              {needsPassword && (
                <label>{view === "reset" ? "New password" : "Password"}
                  <input name="password" type="password" autoComplete={view === "login" || verifying ? "current-password" : "new-password"}
                    minLength={view === "login" || verifying ? undefined : 12} maxLength={72} required />
                </label>
              )}
              {view === "reset" && <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /></label>}
              <button className="store-button" disabled={busy} type="submit">
                {busy ? "Please wait…" : view === "login" ? "Sign in" : view === "register" ? "Create account" :
                  view === "reset" ? "Update password" : view === "verify" && token ? "Verify email" : "Send email link"}
              </button>
            </form>
          )}
          <div className="account-links">
            {view === "login" ? <>
              <Link href="/account?view=register">Create an account</Link>
              <Link href="/account?view=forgot">Forgot password?</Link>
              <Link href="/account?view=verify">Resend verification</Link>
            </> : <Link href="/account">Back to sign in</Link>}
          </div>
        </section>
      </div>
    </main>
  );
}
