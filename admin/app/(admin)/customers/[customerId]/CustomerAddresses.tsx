"use client";

import { useMutation } from "@apollo/client/react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { MapPin, Plus } from "lucide-react";
import { getCountries } from "libphonenumber-js/min";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { Button } from "@/components/ui/button";
import { ADD_CUSTOMER_ADDRESS, DELETE_CUSTOMER_ADDRESS, MAKE_DEFAULT_ADDRESS, UPDATE_CUSTOMER_ADDRESS } from "@/graphql/customers/customerOperations";
import { useFormHandler } from "@/hooks/useFormHandler";
import { getGraphQLError } from "@/utils/graphqlError";
import { phoneCodeOptions } from "@/utils/phoneCodeOptions";

const regions = new Intl.DisplayNames(["en"], { type: "region" });
const countryOptions = getCountries()
    .map((country) => ({ value: country, label: regions.of(country) ?? country, searchText: country }))
    .sort((a, b) => a.label.localeCompare(b.label));

const addressFields = [
    { key: "addressName", label: "Address Name", required: true, placeholder: "Home or Office" },
    { key: "firstName", label: "Recipient First Name", required: true },
    { key: "lastName", label: "Recipient Last Name", required: true },
    { key: "companyName", label: "Company Name" },
    { key: "addressLine1", label: "Address Line 1", required: true },
    { key: "addressLine2", label: "Address Line 2" },
    { key: "city", label: "City", required: true },
    { key: "state", label: "State / Region" },
    { key: "postalCode", label: "Postal Code" },
    { key: "countryCode", label: "Country", required: true, placeholder: "Select country" },
    { key: "phoneCode", label: "Phone Code", placeholder: "+91" },
    { key: "phone", label: "Phone Number" },
] as const satisfies ReadonlyArray<{ key: string; label: string; required?: boolean; placeholder?: string }>;

type AddressKey = (typeof addressFields)[number]["key"];
export type SavedAddress = Record<AddressKey, string | null> & { id: number; isDefault: boolean };

interface Props {
    customerId: number;
    addresses: SavedAddress[];
    onChange: () => Promise<void>;
}

export default function CustomerAddresses({ customerId, addresses, onChange }: Props) {
    const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<SavedAddress | null>(null);
    const [setDefault, { loading: settingDefault }] = useMutation(MAKE_DEFAULT_ADDRESS);
    const [deleteAddress, { loading: deleting }] = useMutation(DELETE_CUSTOMER_ADDRESS);
    const busy = settingDefault || deleting;

    async function makeDefault(id: number) {
        try {
            await setDefault({ variables: { customerId, id } });
            await onChange();
            toast.success("Default address updated.");
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    async function remove(id: number) {
        try {
            await deleteAddress({ variables: { customerId, id } });
            await onChange();
            toast.success("Address deleted.");
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    return (
        <section aria-labelledby="saved-addresses" className="space-y-4 rounded-md border bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 id="saved-addresses" className="text-lg font-semibold">Saved Addresses</h2>
                    <p className="mt-1 text-sm text-brand-text-subtle">Manage delivery addresses and choose the default.</p>
                </div>
                {addresses.length > 0 && (
                    <Button type="button" disabled={busy || editing !== null} onClick={() => setEditing("new")}>
                        <Plus aria-hidden="true" className="size-4" /> Add Address
                    </Button>
                )}
            </div>
            {editing !== null && (
                <AddressForm key={editing === "new" ? "new" : editing.id} customerId={customerId}
                    address={editing === "new" ? undefined : editing} onCancel={() => setEditing(null)}
                    onSave={async () => { await onChange(); setEditing(null); }} />
            )}
            {addresses.length === 0 ? (
                editing === null && (
                    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed bg-brand-blue/5 p-7 text-center">
                        <span className="grid size-11 place-items-center rounded-full bg-brand-blue/10 text-brand-blue-dark">
                            <MapPin aria-hidden="true" className="size-5" />
                        </span>
                        <div>
                            <p className="font-semibold">No saved addresses</p>
                            <p className="mt-1 text-sm text-brand-text-subtle">The first address you add becomes the default.</p>
                        </div>
                        <Button type="button" variant="outline" disabled={busy} onClick={() => setEditing("new")}>
                            <Plus aria-hidden="true" className="size-4" /> Add Address
                        </Button>
                    </div>
                )
            ) : (
                <ul className="grid gap-4 md:grid-cols-2">
                    {addresses.map((address) => (
                        <li key={address.id} className={`space-y-3 rounded-lg border p-4 ${address.isDefault ? "border-brand-blue/30 bg-brand-blue/5" : ""}`}>
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="flex items-center gap-2 font-semibold">
                                    <MapPin aria-hidden="true" className="size-4 shrink-0 text-brand-blue-dark" />
                                    {address.addressName}
                                </h3>
                                {address.isDefault && <span className="rounded-full bg-brand-blue/10 px-2.5 py-1 text-xs font-medium text-brand-blue-dark">Default</span>}
                            </div>
                            <address className="text-sm not-italic leading-relaxed text-brand-text-subtle">
                                {[ `${address.firstName} ${address.lastName}`, address.companyName, address.addressLine1,
                                    address.addressLine2, [address.city, address.state, address.postalCode].filter(Boolean).join(", "),
                                    address.countryCode ? regions.of(address.countryCode) ?? address.countryCode : null, [address.phoneCode, address.phone].filter(Boolean).join(" ") ]
                                    .filter(Boolean).map((line, index) => <div key={index}>{line}</div>)}
                            </address>
                            <div className="flex flex-wrap gap-2">
                                <Button type="button" size="sm" variant="outline" disabled={busy || editing !== null}
                                    onClick={() => setEditing(address)}>Edit</Button>
                                {!address.isDefault && (
                                    <Button type="button" size="sm" variant="outline" disabled={busy || editing !== null}
                                        onClick={() => makeDefault(address.id)}>Make Default</Button>
                                )}
                                <Button type="button" size="sm" variant="destructive" disabled={busy || editing !== null}
                                    onClick={() => setDeleteTarget(address)}>Delete</Button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {deleteTarget && (
                <DeleteAlertModal isOpen itemId={deleteTarget.id} name={`Address ${deleteTarget.addressName}`}
                    loadingDelete={deleting} onClose={() => setDeleteTarget(null)} onConfirm={remove} />
            )}
        </section>
    );
}

function AddressForm({ customerId, address, onCancel, onSave }: {
    customerId: number; address?: SavedAddress; onCancel: () => void; onSave: () => Promise<void>;
}) {
    const initial = Object.fromEntries(addressFields.map(({ key }) => [key, address?.[key] ?? ""])) as Record<AddressKey, string>;
    const { form, handleChange, errors, setErrors } = useFormHandler(initial);
    const [error, setError] = useState("");
    const [addAddress, { loading: adding }] = useMutation(ADD_CUSTOMER_ADDRESS);
    const [updateAddress, { loading: updating }] = useMutation(UPDATE_CUSTOMER_ADDRESS);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (adding || updating) return;
        const validation = Object.fromEntries(addressFields.flatMap((field) =>
            "required" in field && field.required && !form[field.key].trim()
                ? [[field.key, `Enter ${field.label.toLowerCase()}.`]]
                : []));
        setErrors(validation);
        setError("");
        if (Object.keys(validation).length) return;
        try {
            if (address) await updateAddress({ variables: { customerId, id: address.id, input: form } });
            else await addAddress({ variables: { customerId, input: form } });
            await onSave();
            toast.success(address ? "Address updated." : "Address added.");
        } catch (err) {
            setError(getGraphQLError(err));
        }
    }

    return (
        <form onSubmit={save} className="rounded-md border p-4">
            <h3 className="mb-4 font-semibold">{address ? "Edit Address" : "Add Address"}</h3>
            <div className="grid gap-5 md:grid-cols-2">
                {addressFields.map((field) => field.key === "phoneCode" ? (
                    <SelectField key={field.key} label={field.label} placeholder="Select dialing code"
                        value={form.phoneCode || null} options={phoneCodeOptions(form.phoneCode)}
                        onChange={(value) => handleChange("phoneCode")(typeof value === "string" ? value : "")}
                        disabled={adding || updating} />
                ) : field.key === "countryCode" ? (
                    <SelectField key={field.key} label="Country" placeholder="Select country" value={form.countryCode || null}
                        options={form.countryCode && !countryOptions.some(({ value }) => value === form.countryCode)
                            ? [{ value: form.countryCode, label: form.countryCode, searchText: form.countryCode }, ...countryOptions]
                            : countryOptions}
                        onChange={(value) => handleChange("countryCode")(typeof value === "string" ? value : "")}
                        error={errors.countryCode ?? ""} required disabled={adding || updating} />
                ) : (
                    <InputField key={field.key} label={field.label} value={form[field.key]} onChange={handleChange(field.key)}
                        error={errors[field.key] ?? ""} required={"required" in field && field.required}
                        placeholder={"placeholder" in field ? field.placeholder : undefined} />
                ))}
            </div>
            {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
            <FormActions isEdit={Boolean(address)} name="Address" isLoading={adding || updating} onCancel={onCancel} />
        </form>
    );
}
