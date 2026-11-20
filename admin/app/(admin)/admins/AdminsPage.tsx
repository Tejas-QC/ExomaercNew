"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useCallback, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ColumnDef } from "@tanstack/react-table";
import { CircleCheck, CircleX } from "lucide-react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import FormActions from "@/components/CommonComps/FormActions";
import TableActions from "@/components/CommonComps/TableActions";
import TooltipWithContent from "@/components/CommonComps/TooltipWithContent";
import { useCursorPagination } from "@/hooks/useCursorPagination";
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
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const handleSearchChange = useCallback((value: string) => {
        setSearch(value);
        resetPagination();
    }, [resetPagination]);
    const [notice, setNotice] = useState("");
    const [actionError, setActionError] = useState("");
    const [busy, setBusy] = useState(false);
    const [statusTarget, setStatusTarget] = useState<Staff | null>(null);

    const staff = useQuery<StaffQuery>(GET_ADMINS, {
        skip: !canView,
        variables: { search, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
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
    const columns: ColumnDef<Staff>[] = [
        {
            id: "rowNumber",
            header: "#",
            enableSorting: false,
            cell: ({ row }) => pagination.pageIndex * pagination.pageSize + row.index + 1,
        },
        {
            id: "name",
            header: "Name",
            enableSorting: false,
            cell: ({ row }) => `${row.original.firstName} ${row.original.lastName}`,
        },
        { accessorKey: "email", header: "Email", enableSorting: false },
        {
            id: "roles",
            header: "Roles",
            enableSorting: false,
            cell: ({ row }) => row.original.roles.map((role) => role.name).join(", ") || "None",
        },
        {
            id: "status",
            header: "Status",
            enableSorting: false,
            cell: ({ row }) => row.original.isActive ? "Active" : "Inactive",
        },
        {
            id: "actions",
            header: "Actions",
            enableSorting: false,
            cell: ({ row }) => {
                const admin = row.original;
                if (!canEdit || (!isSuperAdmin && admin.roles.some((role) => role.slug === "super-admin"))) {
                    return null;
                }

                const statusLabel = admin.isActive ? "Deactivate" : "Activate";
                const StatusIcon = admin.isActive ? CircleX : CircleCheck;

                return (
                    <TableActions
                        showDelete={false}
                        disabled={busy}
                        onEdit={() => {
                            setStatusTarget(null);
                            setForm({ ...admin, roleIds: admin.roles.map((role) => role.id) });
                        }}
                    >
                        {String(admin.id) !== String(user?.id) && (
                            <TooltipWithContent content={statusLabel}>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant={admin.isActive ? "destructive" : "outline"}
                                    className="size-8"
                                    disabled={busy}
                                    aria-label={statusLabel}
                                    onClick={() => {
                                        setForm(null);
                                        setStatusTarget(admin);
                                    }}
                                >
                                    <StatusIcon aria-hidden="true" className="h-4 w-4" />
                                </Button>
                            </TooltipWithContent>
                        )}
                    </TableActions>
                );
            },
        },
    ];

    return (
        <section className="space-y-5">
            <AdminListHeader
                title="Admins"
                description="Manage admin accounts, roles, and access."
                addAction={canAdd ? {
                    label: "Add Admin",
                    onClick: () => {
                        setStatusTarget(null);
                        setForm(emptyForm);
                    },
                    disabled: busy,
                } : undefined}
            />
            {notice && <p role="status">{notice}</p>}
            {actionError && <p role="alert" className="text-red-600">{actionError}</p>}
            {form && (
                <form key={form.id ?? "new"} onSubmit={save} className="max-w-xl space-y-4 rounded-md border bg-white p-5 shadow-sm">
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
                                    <input type="checkbox" className="h-4 w-4 accent-brand-blue" checked={form.roleIds.includes(role.id)} onChange={(event) => setForm({
                                        ...form,
                                        roleIds: event.target.checked ? [...form.roleIds, role.id] : form.roleIds.filter((id) => id !== role.id),
                                    })} />
                                    {role.name}
                                </label>
                            ))}
                        </fieldset>
                    )}
                    <FormActions
                        name="Admin"
                        isEdit={form.id != null}
                        isLoading={busy}
                        submitDisabled={isSuperAdmin && !roles.data}
                        onCancel={() => setForm(null)}
                    />
                </form>
            )}
            {statusTarget && (
                <div className="flex flex-wrap items-center gap-3 rounded-md border bg-white p-4 shadow-sm">
                    <p>{statusTarget.isActive ? "Deactivate" : "Activate"} {statusTarget.email}?</p>
                    <Button disabled={busy} onClick={changeStatus}>Confirm</Button>
                    <Button variant="outline" disabled={busy} onClick={() => setStatusTarget(null)}>Cancel</Button>
                </div>
            )}
            <div className="overflow-hidden rounded-xl bg-[#e6ebf5] shadow-sm">
                <DataTable
                    data={rows}
                    columns={columns}
                    isLoading={staff.loading && !staff.previousData}
                    isError={staff.error}
                    pagination={pagination}
                    onPaginationChange={(nextPagination) => handlePaginationChange(nextPagination, pageInfo)}
                    hasNextPage={pageInfo?.hasNextPage ?? false}
                    noResultsText={staff.loading ? "Loading admins…" : "No admins found."}
                    SearchOption
                    onSearchChange={handleSearchChange}
                />
            </div>
        </section>
    );
}
