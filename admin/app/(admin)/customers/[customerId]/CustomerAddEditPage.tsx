"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import { Input } from "@/components/ui/input";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { CREATE_CUSTOMER, GET_CUSTOMER_FOR_EDIT, UPDATE_CUSTOMER } from "@/graphql/customers/customerOperations";
import { useFormHandler } from "@/hooks/useFormHandler";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { phoneCodeOptions } from "@/utils/phoneCodeOptions";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import CustomerAddresses from "./CustomerAddresses";
import type { SavedAddress } from "./CustomerAddressEditor";

type Customer = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneCode: string | null;
    phone: string | null;
    profileImage: string | null;
    addresses: SavedAddress[];
};

export default function CustomerAddEditPage({ customerId }: { customerId?: number }) {
    const isEdit = customerId !== undefined;
    const permission = isEdit ? PERMISSIONS.CUSTOMER.EDIT : PERMISSIONS.CUSTOMER.ADD;
    const { user, isLoading } = usePermissionGuard(permission);
    const canAccess = !isLoading && hasPermission(user, permission);
    const result = useQuery<{ getCustomerForEdit: Customer }>(GET_CUSTOMER_FOR_EDIT, {
        skip: !isEdit || !canAccess,
        variables: { id: customerId },
        fetchPolicy: "no-cache",
    });
    if (!isLoading && !canAccess) return null;
    const title = isEdit ? "Edit Customer" : "Add Customer";
    const customer = result.data?.getCustomerForEdit;

    return (
        <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
                    <p className="text-sm text-brand-text-subtle sm:text-base">
                        {isEdit ? "Update customer details and manage saved addresses." : "Create a new customer account."}
                    </p>
                </div>
                <Breadcrumb items={[{ label: "Customers", href: "/customers" }, { label: title }]} />
            </div>
            {result.error ? (
                <p role="alert" className="rounded-md border bg-red-100 p-4 text-red-700">{getGraphQLError(result.error)}</p>
            ) : isLoading || (isEdit && (!customer || customer.id !== customerId)) ? (
                <AddEditPageSkeleton />
            ) : (
                <>
                    <CustomerForm key={customerId ?? "add"} customer={customer} />
                    {customer && (
                        <CustomerAddresses key={customer.id} customerId={customer.id}
                            addresses={customer.addresses} onChange={async () => { await result.refetch(); }} />
                    )}
                </>
            )}
        </section>
    );
}

function CustomerForm({ customer }: { customer?: Customer }) {
    const router = useRouter();
    const { form, handleChange, errors, setErrors } = useFormHandler({
        firstName: customer?.firstName ?? "",
        lastName: customer?.lastName ?? "",
        email: customer?.email ?? "",
        phoneCode: customer?.phoneCode ?? "",
        phone: customer?.phone ?? "",
        password: "",
    });
    const [error, setError] = useState("");
    const [imageError, setImageError] = useState("");
    const [image, setImage] = useState<{ file: File; url: string } | null>(null);
    useEffect(() => {
        if (!image) return;
        return () => URL.revokeObjectURL(image.url);
    }, [image]);
    const [createCustomer, { loading: creating }] = useMutation(CREATE_CUSTOMER);
    const [updateCustomer, { loading: updating }] = useMutation(UPDATE_CUSTOMER);
    const busy = creating || updating;

    function selectImage(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        setImageError("");
        if (!file) {
            setImage(null);
            return;
        }
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
            setImageError("Choose a JPEG, PNG, or WebP image up to 2 MB.");
            setImage(null);
            event.target.value = "";
            return;
        }
        setImage({ file, url: URL.createObjectURL(file) });
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const { password, ...fields } = form;
        const firstName = fields.firstName.trim();
        const lastName = fields.lastName.trim();
        const email = fields.email.trim();
        const validation = {
            firstName: !firstName ? "Enter the first name." : null,
            lastName: !lastName ? "Enter the last name." : null,
            email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter a valid email address." : null,
            password: !customer && (password.length < 12 || new TextEncoder().encode(password).length > 72)
                ? "Use at least 12 characters and at most 72 bytes." : null,
        };
        setErrors(validation);
        setError("");
        if (Object.values(validation).some(Boolean)) return;
        const input = { ...fields, firstName, lastName, email, ...(image ? { profileImage: image.file } : {}) };

        try {
            if (customer) await updateCustomer({ variables: { id: customer.id, input } });
            else await createCustomer({ variables: { input: { ...input, password } } });
            toast.success(customer ? "Customer updated." : "Customer created.");
            router.push("/customers");
        } catch (err) {
            setError(getGraphQLError(err));
        }
    }

    const preview = image?.url ?? customer?.profileImage;

    return (
        <div className="rounded-md border bg-white p-5 shadow-sm">
            <form onSubmit={save} noValidate>
                <div className="mb-5 flex flex-wrap items-center gap-4 border-b pb-5">
                    {preview ? (
                        <Image src={preview} alt="Customer profile" width={80} height={80}
                            unoptimized={Boolean(image)} className="size-20 rounded-full border object-cover" />
                    ) : (
                        <span className="grid size-20 place-items-center rounded-full bg-brand-blue/10 text-xl font-semibold text-brand-blue-dark" aria-hidden="true">
                            {(`${form.firstName.trim()[0] ?? ""}${form.lastName.trim()[0] ?? ""}` || "—").toUpperCase()}
                        </span>
                    )}
                    <div className="space-y-1">
                        <label htmlFor="customer-profile-image" className="block text-sm font-medium text-slate-700">Profile Image</label>
                        <Input id="customer-profile-image" type="file" accept="image/jpeg,image/png,image/webp"
                            aria-describedby="customer-profile-image-help" aria-invalid={Boolean(imageError)}
                            className="w-full max-w-72 bg-white" disabled={busy} onChange={selectImage} />
                        <p id="customer-profile-image-help" className="text-xs text-brand-text-subtle">JPEG, PNG, or WebP. Up to 2 MB.</p>
                        {imageError && <p role="alert" className="text-sm text-red-700">{imageError}</p>}
                    </div>
                </div>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <InputField label="First Name" placeholder="Enter first name" value={form.firstName}
                        onChange={handleChange("firstName")} error={errors.firstName ?? ""} required />
                    <InputField label="Last Name" placeholder="Enter last name" value={form.lastName}
                        onChange={handleChange("lastName")} error={errors.lastName ?? ""} required />
                    <InputField label="Email" placeholder="Enter email" type="email" value={form.email}
                        onChange={handleChange("email")} error={errors.email ?? ""} required />
                    {!customer && (
                        <InputField label="Initial Password" placeholder="Enter initial password" type="password" value={form.password}
                            onChange={handleChange("password")} error={errors.password ?? ""} required />
                    )}
                    <SelectField label="Phone Code" placeholder="Select dialing code" value={form.phoneCode || null}
                        options={phoneCodeOptions(form.phoneCode)} onChange={(value) => handleChange("phoneCode")(typeof value === "string" ? value : "")}
                        disabled={busy} />
                    <InputField label="Phone Number" placeholder="Enter phone number" type="tel" value={form.phone} onChange={handleChange("phone")} />
                </div>
                {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
                <FormActions name="Customer" isEdit={Boolean(customer)} isLoading={busy} cancelHref="/customers" />
            </form>
        </div>
    );
}
