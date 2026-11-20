"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CREATE_ADMIN, GET_ADMINS, GET_ASSIGNABLE_ROLES, SET_ADMIN_ACTIVE, UPDATE_ADMIN } from "@/graphql/admins/adminOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";

type Role = { id: number; slug: string; name: string };
type Staff = { id: number; firstName: string; lastName: string; email: string; isActive: boolean; roles: Role[] };
type StaffQuery = { getAdmins: { data: Staff[]; pageInfo: { hasNextPage: boolean; endCursor: number | null } } };
type Form = { id: number | null; firstName: string; lastName: string; email: string; roleIds: number[] };
const emptyForm: Form = { id: null, firstName: "", lastName: "", email: "", roleIds: [] };

export default function AdminsPage() {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.ADMIN.VIEW);
    const canView = !isLoading && hasPermission(user, PERMISSIONS.ADMIN.VIEW);
    const canAdd = hasPermission(user, PERMISSIONS.ADMIN.ADD);
    const canEdit = hasPermission(user, PERMISSIONS.ADMIN.EDIT);
    const isSuperAdmin = user?.isSuperAdmin === true;

    const [form, setForm] = useState<Form | null>(null);
    const [search, setSearch] = useState("");
    const [cursors, setCursors] = useState<(number | null)[]>([null]);
    const [notice, setNotice] = useState("");
    const [actionError, setActionError] = useState("");
    const [busy, setBusy] = useState(false);
    const [statusTarget, setStatusTarget] = useState<Staff | null>(null);

    const staff = useQuery<StaffQuery>(GET_ADMINS, {
        skip: !canView,
        variables: { search, after: cursors.at(-1) },
        fetchPolicy: "no-cache",
    });
    const roles = useQuery<{ getAssignableAdminRoles: Role[] }>(GET_ASSIGNABLE_ROLES, {
        skip: !canView || !isSuperAdmin || form === null,
        fetchPolicy: "no-cache",
    });
    const [createAdmin] = useMutation(CREATE_ADMIN);
    const [updateAdmin] = useMutation(UPDATE_ADMIN);
    const [setAdminActive] = useMutation(SET_ADMIN_ACTIVE);

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!form || busy) return;
        const { id, firstName, lastName, email, roleIds } = form;
        const input = { firstName, lastName, email, ...(isSuperAdmin ? { roleIds } : {}) };
        setBusy(true);
        setActionError("");
        setNotice("");
        try {
            if (id == null) {
                const password = new FormData(event.currentTarget).get("password");
                await createAdmin({ variables: { input: { ...input, password } } });
            } else {
                await updateAdmin({ variables: { id, input } });
            }
            setForm(null);
            setNotice(id == null ? "Admin created." : "Admin updated.");
            await staff.refetch();
        } catch (error) {
            setActionError(getGraphQLError(error));
        } finally {
            setBusy(false);
        }
    }

    async function changeStatus() {
        if (!statusTarget || busy) return;
        setBusy(true);
        setActionError("");
        setNotice("");
        try {
            await setAdminActive({ variables: { id: statusTarget.id, isActive: !statusTarget.isActive } });
            setNotice(statusTarget.isActive ? "Admin deactivated." : "Admin activated.");
            setStatusTarget(null);
            await staff.refetch();
        } catch (error) {
            setActionError(getGraphQLError(error));
        } finally {
            setBusy(false);
        }
    }

    if (!canView) return null;
    const rows = staff.data?.getAdmins.data ?? [];
    const pageInfo = staff.data?.getAdmins.pageInfo;
    const nextCursor = pageInfo?.endCursor;

    return (
        <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold">Admins</h1>
                {canAdd && <Button disabled={busy} onClick={() => { setStatusTarget(null); setForm(emptyForm); }}>Add admin</Button>}
            </div>
            {notice && <p role="status">{notice}</p>}
            {actionError && <p role="alert" className="text-red-600">{actionError}</p>}
            {form && (
                <form key={form.id ?? "new"} onSubmit={save} className="max-w-xl space-y-4 rounded-xl border p-5">
                    <h2 className="text-lg font-semibold">{form.id == null ? "Add admin" : "Edit admin"}</h2>
                    <label className="block space-y-1">First name
                        <Input required maxLength={100} value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} />
                    </label>
                    <label className="block space-y-1">Last name
                        <Input required maxLength={100} value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} />
                    </label>
                    <label className="block space-y-1">Email
                        <Input required type="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
                    </label>
                    {form.id == null && (
                        <label className="block space-y-1">Initial password
                            <Input required type="password" name="password" minLength={12} maxLength={72} autoComplete="new-password" />
                        </label>
                    )}
                    {isSuperAdmin && (
                        <fieldset className="space-y-2">
                            <legend className="font-medium">Roles</legend>
                            {roles.loading && <p>Loading roles…</p>}
                            {roles.error && <p role="alert">{getGraphQLError(roles.error)}</p>}
                            {roles.data?.getAssignableAdminRoles.map((role) => (
                                <label key={role.id} className="flex items-center gap-2">
                                    <input type="checkbox" checked={form.roleIds.includes(role.id)} onChange={(event) => setForm({
                                        ...form,
                                        roleIds: event.target.checked ? [...form.roleIds, role.id] : form.roleIds.filter((id) => id !== role.id),
                                    })} />
                                    {role.name}
                                </label>
                            ))}
                        </fieldset>
                    )}
                    <div className="flex gap-2">
                        <Button type="submit" disabled={busy || (isSuperAdmin && !roles.data)}>Save admin</Button>
                        <Button type="button" variant="outline" disabled={busy} onClick={() => setForm(null)}>Cancel</Button>
                    </div>
                </form>
            )}
            {statusTarget && (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
                    <p>{statusTarget.isActive ? "Deactivate" : "Activate"} {statusTarget.email}?</p>
                    <Button disabled={busy} onClick={changeStatus}>Confirm</Button>
                    <Button variant="outline" disabled={busy} onClick={() => setStatusTarget(null)}>Cancel</Button>
                </div>
            )}
            <Input aria-label="Search admins" placeholder="Search by name or email" className="max-w-sm" value={search} onChange={(event) => {
                setSearch(event.target.value);
                setCursors([null]);
            }} />
            {staff.error && <p role="alert">{getGraphQLError(staff.error)}</p>}
            {staff.loading && <p role="status">Loading admins…</p>}
            <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-sm">
                    <thead className="border-b">
                        <tr>{["Name", "Email", "Roles", "Status", "Actions"].map((label) => <th key={label} scope="col" className="p-3">{label}</th>)}</tr>
                    </thead>
                    <tbody>
                        {!staff.loading && !staff.error && rows.length === 0 && <tr><td colSpan={5} className="p-3">No admins found.</td></tr>}
                        {rows.map((admin) => {
                            const canManage = canEdit && (isSuperAdmin || !admin.roles.some((role) => role.slug === "super-admin"));
                            return (
                                <tr key={admin.id} className="border-b last:border-0">
                                    <td className="p-3">{admin.firstName} {admin.lastName}</td>
                                    <td className="p-3">{admin.email}</td>
                                    <td className="p-3">{admin.roles.map((role) => role.name).join(", ") || "None"}</td>
                                    <td className="p-3">{admin.isActive ? "Active" : "Inactive"}</td>
                                    <td className="p-3">
                                        {canManage && <div className="flex gap-2">
                                            <Button size="sm" variant="outline" disabled={busy} onClick={() => {
                                                setStatusTarget(null);
                                                setForm({ ...admin, roleIds: admin.roles.map((role) => role.id) });
                                            }}>Edit</Button>
                                            {String(admin.id) !== String(user?.id) && (
                                                <Button size="sm" variant="outline" disabled={busy} onClick={() => {
                                                    setForm(null);
                                                    setStatusTarget(admin);
                                                }}>{admin.isActive ? "Deactivate" : "Activate"}</Button>
                                            )}
                                        </div>}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <div className="flex gap-2">
                <Button variant="outline" disabled={staff.loading || cursors.length < 2} onClick={() => setCursors(cursors.slice(0, -1))}>Previous</Button>
                <Button variant="outline" disabled={staff.loading || !pageInfo?.hasNextPage || nextCursor == null} onClick={() => {
                    if (nextCursor != null) setCursors([...cursors, nextCursor]);
                }}>Next</Button>
            </div>
        </section>
    );
}
