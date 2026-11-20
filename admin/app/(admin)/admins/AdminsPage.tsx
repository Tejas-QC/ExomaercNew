"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import type { ColumnDef } from "@tanstack/react-table";
import { CircleCheck, CircleX } from "lucide-react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import TableActions from "@/components/CommonComps/TableActions";
import TooltipWithContent from "@/components/CommonComps/TooltipWithContent";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { DELETE_ADMIN, GET_ADMINS, SET_ADMIN_ACTIVE } from "@/graphql/admins/adminOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";

type Role = { id: number; slug: string; name: string };
type Staff = { id: number; firstName: string; lastName: string; email: string; isActive: boolean; roles: Role[] };
type StaffQuery = { getAdmins: { data: Staff[]; pageInfo: { hasNextPage: boolean; endCursor: number | null } } };

export default function AdminsPage() {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.ADMIN.VIEW);
    const canView = !isLoading && hasPermission(user, PERMISSIONS.ADMIN.VIEW);
    const canAdd = hasPermission(user, PERMISSIONS.ADMIN.ADD);
    const canEdit = hasPermission(user, PERMISSIONS.ADMIN.EDIT);
    const canDelete = hasPermission(user, PERMISSIONS.ADMIN.DELETE);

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
    const [deleteTarget, setDeleteTarget] = useState<Staff | null>(null);

    const staff = useQuery<StaffQuery>(GET_ADMINS, {
        skip: !canView,
        variables: { search, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
        fetchPolicy: "no-cache",
    });
    const [setAdminActive] = useMutation(SET_ADMIN_ACTIVE);
    const [deleteAdmin] = useMutation(DELETE_ADMIN);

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
    async function removeAdmin(id: number) {
        if (busy) return;
        setBusy(true);
        setActionError("");
        setNotice("");
        try {
            await deleteAdmin({ variables: { id } });
            setNotice("Admin deleted.");
            if (rows.length === 1 && pagination.pageIndex > 0) {
                resetPagination();
            } else {
                await staff.refetch();
            }
        } catch (error) {
            setActionError(getGraphQLError(error));
        } finally {
            setBusy(false);
        }
    }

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
                const isOwnAccount = String(admin.id) === String(user?.id);
                const isProtected = admin.roles.some((role) => role.slug === "super-admin");
                const showEdit = canEdit && (!isProtected || isOwnAccount);
                const showDelete = canDelete && !isProtected && !isOwnAccount;
                if (!showEdit && !showDelete) {
                    return null;
                }

                const statusLabel = admin.isActive ? "Deactivate" : "Activate";
                const StatusIcon = admin.isActive ? CircleX : CircleCheck;

                return (
                    <TableActions
                        showEdit={showEdit}
                        showDelete={showDelete}
                        onDelete={() => {
                            setStatusTarget(null);
                            setDeleteTarget(admin);
                        }}
                        disabled={busy}
                        editHref={`/admins/${admin.id}`}
                    >
                        {showEdit && !isOwnAccount && (
                            <TooltipWithContent content={statusLabel}>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant={admin.isActive ? "destructive" : "outline"}
                                    className="size-8"
                                    disabled={busy}
                                    aria-label={statusLabel}
                                    onClick={() => {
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
                addAction={canAdd ? { label: "Add Admin", href: "/admins/add" } : undefined}
            />
            {notice && <p role="status">{notice}</p>}
            {actionError && <p role="alert" className="text-red-600">{actionError}</p>}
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
            {deleteTarget && (
                <DeleteAlertModal
                    isOpen
                    itemId={deleteTarget.id}
                    name={`Admin ${deleteTarget.email}`}
                    loadingDelete={busy}
                    onClose={() => setDeleteTarget(null)}
                    onConfirm={removeAdmin}
                />
            )}
        </section>
    );
}
