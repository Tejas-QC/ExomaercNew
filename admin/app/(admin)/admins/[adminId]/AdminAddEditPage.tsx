"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { CREATE_ADMIN, GET_ADMIN_FOR_EDIT, GET_ASSIGNABLE_ROLES, UPDATE_ADMIN } from "@/graphql/admins/adminOperations";
import { useFormHandler } from "@/hooks/useFormHandler";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import { toastStyles } from "@/utils/toastStyles";

type Role = { id: number; name: string };
type Staff = { id: number; firstName: string; lastName: string; email: string; roles: Role[] };

export default function AdminAddEditPage({ adminId }: { adminId?: number }) {
    const isEdit = adminId !== undefined;
    const permission = isEdit ? PERMISSIONS.ADMIN.EDIT : PERMISSIONS.ADMIN.ADD;
    const { user, isLoading } = usePermissionGuard(permission);
    const canAccess = !isLoading && hasPermission(user, permission);
    const canAssignRoles = user?.isSuperAdmin === true;
    const admin = useQuery<{ getAdminForEdit: Staff }>(GET_ADMIN_FOR_EDIT, {
        skip: !canAccess || !isEdit,
        variables: { id: adminId },
        fetchPolicy: "no-cache",
    });
    const roles = useQuery<{ getAssignableAdminRoles: Role[] }>(GET_ASSIGNABLE_ROLES, {
        skip: !canAccess || !canAssignRoles,
        fetchPolicy: "no-cache",
    });

    if (!isLoading && !canAccess) return null;
    const title = isEdit ? "Edit Admin" : "Add Admin";
    const error = admin.error ?? roles.error;

    return (
        <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-xl font-bold sm:text-2xl">{title}</h1>
                    <p className="text-sm text-brand-text-subtle sm:text-base">
                        {isEdit ? "Update admin details." : "Create a new admin."}
                    </p>
                </div>
                <Breadcrumb items={[{ label: "Admins", href: "/admins" }, { label: title }]} />
            </div>
            {error ? (
                <p role="alert" className="rounded-md border bg-red-200 p-4 text-red-700 shadow-sm">{getGraphQLError(error)}</p>
            ) : isLoading || admin.loading || roles.loading || (isEdit && !admin.data) || (canAssignRoles && !roles.data) ? (
                <AddEditPageSkeleton />
            ) : (
                <AdminForm
                    key={adminId ?? "add"}
                    admin={admin.data?.getAdminForEdit}
                    assignableRoles={canAssignRoles ? roles.data?.getAssignableAdminRoles : undefined}
                />
            )}
        </section>
    );
}

function AdminForm({ admin, assignableRoles }: { admin?: Staff; assignableRoles?: Role[] }) {
    const router = useRouter();
    const { form, handleChange, errors, setErrors } = useFormHandler({
        firstName: admin?.firstName ?? "",
        lastName: admin?.lastName ?? "",
        email: admin?.email ?? "",
        password: "",
    });
    const [roleIds, setRoleIds] = useState(admin?.roles.map(({ id }) => id) ?? []);
    const [saveError, setSaveError] = useState("");
    const [createAdmin, { loading: creating }] = useMutation(CREATE_ADMIN);
    const [updateAdmin, { loading: updating }] = useMutation(UPDATE_ADMIN);
    const busy = creating || updating;

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;

        const firstName = form.firstName.trim();
        const lastName = form.lastName.trim();
        const email = form.email.trim();
        const validation = {
            firstName: !firstName || firstName.length > 100 ? "Enter a first name of up to 100 characters." : null,
            lastName: !lastName || lastName.length > 100 ? "Enter a last name of up to 100 characters." : null,
            email: email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? "Enter a valid email address." : null,
            password: !admin && (form.password.length < 12 || new TextEncoder().encode(form.password).length > 72)
                ? "Use at least 12 characters and at most 72 bytes." : null,
        };
        setErrors(validation);
        setSaveError("");
        if (Object.values(validation).some(Boolean)) return;

        const input = { firstName, lastName, email, ...(assignableRoles ? { roleIds } : {}) };
        try {
            if (admin) {
                await updateAdmin({ variables: { id: admin.id, input } });
            } else {
                await createAdmin({ variables: { input: { ...input, password: form.password } } });
            }
            toast.success(admin ? "Admin updated." : "Admin created.", toastStyles.success);
            router.push("/admins");
        } catch (error) {
            setSaveError(getGraphQLError(error));
        }
    }

    return (
        <div className="rounded-md border bg-white p-5 shadow-sm">
            <form onSubmit={save} noValidate>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <InputField label="First Name" placeholder="Enter first name" value={form.firstName} onChange={handleChange("firstName")} error={errors.firstName ?? ""} required />
                    <InputField label="Last Name" placeholder="Enter last name" value={form.lastName} onChange={handleChange("lastName")} error={errors.lastName ?? ""} required />
                    <InputField label="Email" placeholder="Enter email" type="email" value={form.email} onChange={handleChange("email")} error={errors.email ?? ""} required />
                    {!admin && (
                        <InputField label="Initial Password" placeholder="Enter initial password" type="password" value={form.password} onChange={handleChange("password")} error={errors.password ?? ""} required />
                    )}
                    {assignableRoles && (
                        <div className="space-y-1 md:col-span-2">
                            <label htmlFor="admin-roles" className="block text-sm font-medium text-slate-700">
                                Roles
                            </label>
                            <Select<number, true>
                                multiple
                                value={roleIds}
                                onValueChange={setRoleIds}
                                items={assignableRoles.map(({ id, name }) => ({ value: id, label: name }))}
                                disabled={busy || assignableRoles.length === 0}
                            >
                                <SelectTrigger id="admin-roles" className="w-full bg-white data-[size=default]:h-10">
                                    <SelectValue placeholder={assignableRoles.length ? "Select roles" : "No roles available"} />
                                </SelectTrigger>
                                <SelectContent alignItemWithTrigger={false}>
                                    {assignableRoles.map(({ id, name }) => (
                                        <SelectItem key={id} value={id}>{name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}
                </div>
                {saveError && <p role="alert" className="mt-4 text-sm text-red-700">{saveError}</p>}
                <FormActions name="Admin" isEdit={Boolean(admin)} isLoading={busy} cancelHref="/admins" />
            </form>
        </div>
    );
}
