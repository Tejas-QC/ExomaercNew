"use client";

import { CombinedGraphQLErrors, type DocumentNode } from "@apollo/client";
import { useApolloClient } from "@apollo/client/react";
import { getCountries, getCountryCallingCode } from "libphonenumber-js/min";
import { useState, type FormEvent } from "react";
import {
  ADD_ADDRESS, CUSTOMER_REFRESH, DEFAULT_ADDRESS, DELETE_ADDRESS, UPDATE_ADDRESS, UPDATE_PROFILE,
} from "../../../graphql/customer/accountOperations";

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const regions = getCountries().map((code) => ({
  code, name: regionNames.of(code) ?? code, dial: `+${getCountryCallingCode(code)}`,
})).sort((a, b) => a.name.localeCompare(b.name));
const dialCodes = [...new Map(regions.map(({ dial }) => [dial, regions.filter((r) => r.dial === dial).map((r) => r.name)])).entries()]
  .sort(([a], [b]) => Number(a) - Number(b));

const addressFields = [
  { name: "addressName", label: "Address name", required: true, max: 80, placeholder: "Home or Office" },
  { name: "firstName", label: "Recipient first name", required: true, max: 100 },
  { name: "lastName", label: "Recipient last name", required: true, max: 100 },
  { name: "companyName", label: "Company", required: false, max: 120 },
  { name: "addressLine1", label: "Street address", required: true, max: 200 },
  { name: "addressLine2", label: "Apartment, unit, or building", required: false, max: 200 },
  { name: "city", label: "City", required: true, max: 100 },
  { name: "state", label: "State or region", required: false, max: 100 },
  { name: "postalCode", label: "Postal code", required: false, max: 24 },
] as const;

type Address = Record<(typeof addressFields)[number]["name"], string | null> & {
  id: number;
  countryCode: string;
  phoneCode: string | null;
  phone: string | null;
  isDefault: boolean;
};
export type CustomerAccount = {
  id: number; firstName: string; lastName: string; email: string;
  phone: string | null; phoneCode: string | null; addresses: Address[];
};
type Props = {
  customer: CustomerAccount;
  onRefresh: () => Promise<void>;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string;
};

function DialCode({ value }: { value?: string | null }) {
  return (
    <label>Dialing code
      <select name="phoneCode" defaultValue={value ?? ""} autoComplete="tel-country-code">
        <option value="">Select dialing code</option>
        {value && !dialCodes.some(([code]) => code === value) && <option value={value}>{value}</option>}
        {dialCodes.map(([code, names]) => (
          <option key={code} value={code}>{code} · {names.slice(0, 2).join(", ")}{names.length > 2 ? " and others" : ""}</option>
        ))}
      </select>
    </label>
  );
}

function values(form: FormData, fields: readonly string[]) {
  return Object.fromEntries(fields.map((key) => [key, String(form.get(key) ?? "")]));
}

export default function AccountDetails({ customer, onRefresh, onSignOut, signingOut, signOutError }: Props) {
  const client = useApolloClient();
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [removing, setRemoving] = useState<Address | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ area: "profile" | "addresses"; message: string; error?: boolean } | null>(null);

  async function perform(area: "profile" | "addresses", mutation: DocumentNode,
    variables: Record<string, unknown>, message: string, after?: () => void) {
    if (busy || signingOut) return;
    setBusy(true);
    setResult(null);
    try {
      try {
        await client.mutate({ mutation, variables });
      } catch (err) {
        if (!CombinedGraphQLErrors.is(err) || !err.errors.some((item) => item.extensions?.code === "UNAUTHENTICATED")) throw err;
        const refresh = await client.mutate<{ customerRefresh: boolean }>({ mutation: CUSTOMER_REFRESH });
        if (!refresh.data?.customerRefresh) {
          await onRefresh();
          return;
        }
        await client.mutate({ mutation, variables });
      }
      await onRefresh();
      after?.();
      setResult({ area, message });
    } catch (err) {
      setResult({ area, message: err instanceof Error ? err.message : "Something went wrong. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = values(new FormData(event.currentTarget), ["firstName", "lastName", "phoneCode", "phone"]);
    void perform("profile", UPDATE_PROFILE, { input }, "Profile updated.");
  }

  function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = values(new FormData(event.currentTarget),
      [...addressFields.map(({ name }) => name), "countryCode", "phoneCode", "phone"]);
    const existing = editing && editing !== "new" ? editing : null;
    void perform("addresses", existing ? UPDATE_ADDRESS : ADD_ADDRESS,
      existing ? { id: existing.id, input } : { input }, existing ? "Address updated." : "Address saved.", () => setEditing(null));
  }

  const disabled = busy || signingOut;
  const formAddress = editing && editing !== "new" ? editing : null;

  function feedback(area: "profile" | "addresses") {
    if (result?.area !== area) return null;
    return <p className={result.error ? "account-error" : "account-success"} role={result.error ? "alert" : "status"}>{result.message}</p>;
  }

  return (
    <main id="main-content" tabIndex={-1} className="account-main page-width">
      <header className="account-banner">
        <div>
          <p className="eyebrow">My account</p>
          <h1>Hi, {customer.firstName}.</h1>
        </div>
        <button className="store-button secondary" disabled={disabled} onClick={() => void onSignOut()}>
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </header>
      {signOutError && <p className="account-error" role="alert">{signOutError}</p>}
      <div className="account-dashboard">
        <section className="account-card" aria-labelledby="profile-heading">
          <h2 id="profile-heading">Your profile</h2>
          <p className="account-muted">Keep your contact details up to date.</p>
          {feedback("profile")}
          <form className="account-form" onSubmit={saveProfile}>
            <div className="account-fields">
              <label>First name<input name="firstName" defaultValue={customer.firstName} autoComplete="given-name" required maxLength={100} /></label>
              <label>Last name<input name="lastName" defaultValue={customer.lastName} autoComplete="family-name" required maxLength={100} /></label>
            </div>
            <label>Email address<input readOnly type="email" value={customer.email} /></label>
            <DialCode value={customer.phoneCode} />
            <label>Phone number<input name="phone" type="tel" defaultValue={customer.phone ?? ""} autoComplete="tel-national" maxLength={32} /></label>
            <button className="store-button" type="submit" disabled={disabled}>Save profile</button>
          </form>
        </section>

        <section className="account-card" aria-labelledby="addresses-heading">
          <div className="account-section-header">
            <div>
              <h2 id="addresses-heading">Saved addresses</h2>
              <p className="account-muted">Name each address and choose one as your default.</p>
            </div>
            <button type="button" className="store-button" disabled={disabled || editing !== null}
              onClick={() => { setRemoving(null); setEditing("new"); }}>+ Add address</button>
          </div>
          {feedback("addresses")}
          {editing !== null && (
            <form className="account-form address-editor" key={formAddress?.id ?? "new"} onSubmit={saveAddress}>
              <h3>{formAddress ? "Edit address" : "Add address"}</h3>
              <div className="account-fields">
                {addressFields.map((field) => (
                  <label key={field.name}>{field.label}
                    <input name={field.name} defaultValue={formAddress?.[field.name] ?? ""} required={field.required}
                      maxLength={field.max} placeholder={"placeholder" in field ? field.placeholder : undefined} />
                  </label>
                ))}
                <label>Country
                  <select name="countryCode" required defaultValue={formAddress?.countryCode ?? ""}>
                    <option value="" disabled>Select country</option>
                    {formAddress && !regions.some(({ code }) => code === formAddress.countryCode) &&
                      <option value={formAddress.countryCode}>{formAddress.countryCode}</option>}
                    {regions.map(({ code, name }) => <option value={code} key={code}>{name}</option>)}
                  </select>
                </label>
                <DialCode value={formAddress?.phoneCode} />
                <label>Phone number<input name="phone" type="tel" defaultValue={formAddress?.phone ?? ""} maxLength={32} /></label>
              </div>
              <div className="address-actions">
                <button className="store-button secondary" type="button" disabled={disabled} onClick={() => setEditing(null)}>Cancel</button>
                <button className="store-button" type="submit" disabled={disabled}>Save address</button>
              </div>
            </form>
          )}
          {!customer.addresses.length && editing === null && (
            <div className="address-empty">
              <h3>No saved addresses yet</h3>
              <p>Add a delivery address. Your first address becomes the default.</p>
            </div>
          )}
          <div className="address-grid">
            {customer.addresses.map((address) => (
              <article className={`address-card${address.isDefault ? " preferred" : ""}`} key={address.id}>
                <div className="address-title"><h3>{address.addressName}</h3>{address.isDefault && <span>Default</span>}</div>
                <address>
                  <strong>{address.firstName} {address.lastName}</strong>
                  {address.companyName && <div>{address.companyName}</div>}
                  <div>{address.addressLine1}</div>
                  {address.addressLine2 && <div>{address.addressLine2}</div>}
                  <div>{[address.city, address.state, address.postalCode].filter(Boolean).join(", ")}</div>
                  <div>{regionNames.of(address.countryCode) ?? address.countryCode}</div>
                  {address.phone && <div>{[address.phoneCode, address.phone].filter(Boolean).join(" ")}</div>}
                </address>
                {removing?.id === address.id ? (
                  <div className="address-actions">
                    <span>Remove this address?</span>
                    <button className="store-button secondary" type="button" disabled={disabled} onClick={() => setRemoving(null)}>Cancel</button>
                    <button className="text-action danger" type="button" disabled={disabled}
                      onClick={() => void perform("addresses", DELETE_ADDRESS, { id: address.id }, "Address removed.", () => setRemoving(null))}>Remove</button>
                  </div>
                ) : (
                  <div className="address-actions">
                    <button className="text-action" type="button" disabled={disabled || editing !== null}
                      onClick={() => { setRemoving(null); setEditing(address); }}>Edit</button>
                    {!address.isDefault && <button className="text-action" type="button" disabled={disabled || editing !== null}
                      onClick={() => void perform("addresses", DEFAULT_ADDRESS, { id: address.id }, "Default address updated.")}>Make default</button>}
                    <button className="text-action danger" type="button" disabled={disabled || editing !== null}
                      onClick={() => setRemoving(address)}>Remove</button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
