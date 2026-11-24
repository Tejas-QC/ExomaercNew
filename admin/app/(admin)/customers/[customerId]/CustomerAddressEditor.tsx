"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { getCountries } from "libphonenumber-js/min";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { ADD_CUSTOMER_ADDRESS, GET_CUSTOMER_FOR_EDIT, UPDATE_CUSTOMER_ADDRESS } from "@/graphql/customers/customerOperations";
import { useFormHandler } from "@/hooks/useFormHandler";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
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

export default function CustomerAddressEditor({ customerId, id }: { customerId: number; id?: number }) {
    const permission = PERMISSIONS.CUSTOMER.EDIT;
    const { user, isLoading } = usePermissionGuard(permission);
    const allowed = !isLoading && hasPermission(user, permission);
    const result = useQuery<{ getCustomerForEdit: { addresses: SavedAddress[] } }>(GET_CUSTOMER_FOR_EDIT, {
        skip: !allowed, variables: { id: customerId }, fetchPolicy: "no-cache",
    });
    const router = useRouter();
    if (isLoading || result.loading) return <AddEditPageSkeleton />;
    if (!allowed) return null;
    if (result.error) return <p role="alert" className="text-destructive">{getGraphQLError(result.error)}</p>;
    const customer = result.data?.getCustomerForEdit;
    const address = customer?.addresses.find((item) => item.id === id);
    if (!customer || (id !== undefined && !address)) return <p role="status">This customer or address could not be found.</p>;
    const title = id === undefined ? "Add Address" : "Edit Address";
    const back = `/customers/${customerId}#saved-addresses`;
    return <section className="space-y-4">
        <AdminListHeader title={title} description="Manage a delivery address for this customer."
            breadcrumb={<Breadcrumb items={[{ label: "Customers", href: "/customers" }, { label: "Saved Addresses", href: back }, { label: title }]} />} />
        <AddressForm key={id ?? "add"} customerId={customerId} address={address} back={back} onSave={() => router.push(back)} />
    </section>;
}

function AddressForm({ customerId, address, back, onSave }: {
    customerId: number; address?: SavedAddress; back: string; onSave: () => void;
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
            onSave();
            toast.success(address ? "Address updated." : "Address added.");
        } catch (err) {
            setError(getGraphQLError(err));
        }
    }

    return (
        <form onSubmit={save} className="rounded-lg border bg-background p-5 shadow-sm">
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
            <FormActions isEdit={Boolean(address)} name="Address" isLoading={adding || updating} cancelHref={back} />
        </form>
    );
}
