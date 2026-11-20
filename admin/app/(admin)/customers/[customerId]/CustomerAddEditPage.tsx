"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { CREATE_CUSTOMER, GET_CUSTOMER_FOR_EDIT, UPDATE_CUSTOMER } from "@/graphql/customers/customerOperations";
import { useFormHandler } from "@/hooks/useFormHandler";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import CustomerAddresses, { type SavedAddress } from "./CustomerAddresses";

type Customer = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneCode: string | null;
    phone: string | null;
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
    const [createCustomer, { loading: creating }] = useMutation(CREATE_CUSTOMER);
    const [updateCustomer, { loading: updating }] = useMutation(UPDATE_CUSTOMER);
    const busy = creating || updating;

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
        const input = { ...fields, firstName, lastName, email };

        try {
            if (customer) await updateCustomer({ variables: { id: customer.id, input } });
            else await createCustomer({ variables: { input: { ...input, password } } });
            toast.success(customer ? "Customer updated." : "Customer created.");
            router.push("/customers");
        } catch (err) {
            setError(getGraphQLError(err));
        }
    }

    return (
        <div className="rounded-md border bg-white p-5 shadow-sm">
            <form onSubmit={save} noValidate>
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
                    <InputField label="Phone Code" placeholder="+91" type="tel" value={form.phoneCode} onChange={handleChange("phoneCode")} />
                    <InputField label="Phone Number" placeholder="Enter phone number" type="tel" value={form.phone} onChange={handleChange("phone")} />
                </div>
                {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
                <FormActions name="Customer" isEdit={Boolean(customer)} isLoading={busy} cancelHref="/customers" />
            </form>
        </div>
    );
}
