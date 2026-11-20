"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { CircleCheck, CircleX } from "lucide-react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import TableActions from "@/components/CommonComps/TableActions";
import TooltipWithContent from "@/components/CommonComps/TooltipWithContent";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { Button } from "@/components/ui/button";
import { DELETE_CUSTOMER, GET_CUSTOMERS, SET_CUSTOMER_ACTIVE } from "@/graphql/customers/customerOperations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";

type Customer = {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneCode: string | null;
    phone: string | null;
    verified: boolean;
    isActive: boolean;
};
type CustomersQuery = {
    getCustomers: { data: Customer[]; pageInfo: { hasNextPage: boolean; endCursor: number | null } };
};

export default function CustomersPage() {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.CUSTOMER.VIEW);
    const canView = !isLoading && hasPermission(user, PERMISSIONS.CUSTOMER.VIEW);
    const canEdit = hasPermission(user, PERMISSIONS.CUSTOMER.EDIT);
    const canDelete = hasPermission(user, PERMISSIONS.CUSTOMER.DELETE);
    const canAdd = hasPermission(user, PERMISSIONS.CUSTOMER.ADD);
    const [search, setSearch] = useState("");
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
    const [statusTarget, setStatusTarget] = useState<Customer | null>(null);
    const [changingStatus, setChangingStatus] = useState(false);
    const changeSearch = useCallback((value: string) => {
        setSearch(value);
        resetPagination();
    }, [resetPagination]);
    const customers = useQuery<CustomersQuery>(GET_CUSTOMERS, {
        skip: !canView,
        variables: { search, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
        fetchPolicy: "no-cache",
    });
    const [setCustomerActive, { loading: statusLoading }] = useMutation(SET_CUSTOMER_ACTIVE);
    const [deleteCustomer, { loading: deleting }] = useMutation(DELETE_CUSTOMER);
    const busy = statusLoading || changingStatus || deleting;
    const rows = customers.data?.getCustomers.data ?? [];
    const pageInfo = customers.data?.getCustomers.pageInfo;

    async function remove(id: number) {
        try {
            await deleteCustomer({ variables: { id } });
            toast.success("Customer deleted.");
            if (rows.length === 1 && pagination.pageIndex > 0) resetPagination();
            else await customers.refetch();
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    async function toggleStatus() {
        if (!statusTarget || busy) return;
        setChangingStatus(true);
        try {
            await setCustomerActive({ variables: { id: statusTarget.id, isActive: !statusTarget.isActive } });
            setStatusTarget(null);
            toast.success(statusTarget.isActive ? "Customer deactivated." : "Customer activated.");
            await customers.refetch();
        } catch (error) {
            toast.error(getGraphQLError(error));
        } finally {
            setChangingStatus(false);
        }
    }

    if (!canView) return null;

    const columns: ColumnDef<Customer>[] = [
        { id: "number", header: "#", cell: ({ row }) => pagination.pageIndex * pagination.pageSize + row.index + 1 },
        { id: "name", header: "Name", cell: ({ row }) => `${row.original.firstName} ${row.original.lastName}` },
        { accessorKey: "email", header: "Email" },
        { id: "phone", header: "Phone", cell: ({ row }) => [row.original.phoneCode, row.original.phone].filter(Boolean).join(" ") || "—" },
        { id: "verified", header: "Verification", cell: ({ row }) => row.original.verified ? "Verified" : "Unverified" },
        { id: "active", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
        {
            id: "actions",
            header: "Actions",
            cell: ({ row }) => {
                const customer = row.original;
                const action = customer.isActive ? "Deactivate" : "Activate";
                const Icon = customer.isActive ? CircleX : CircleCheck;
                return (
                    <TableActions editHref={`/customers/${customer.id}`} showEdit={canEdit} showDelete={canDelete}
                        disabled={busy} onDelete={() => { setStatusTarget(null); setDeleteTarget(customer); }}>
                        {canEdit && (
                            <TooltipWithContent content={action}>
                                <Button type="button" variant={customer.isActive ? "destructive" : "outline"} size="icon"
                                    className="size-8" aria-label={action} disabled={busy}
                                    onClick={() => setStatusTarget(customer)}><Icon aria-hidden="true" className="size-4" /></Button>
                            </TooltipWithContent>
                        )}
                    </TableActions>
                );
            },
        },
    ];

    return (
        <section className="space-y-5">
            <AdminListHeader title="Customers" description="Manage customer accounts and saved addresses."
                addAction={canAdd ? { label: "Add Customer", href: "/customers/add" } : undefined} />
            {statusTarget && (
                <div className="flex flex-wrap items-center gap-3 rounded-md border bg-white p-4 shadow-sm">
                    <p>{statusTarget.isActive ? "Deactivate" : "Activate"} {statusTarget.email}?</p>
                    <Button disabled={busy} onClick={toggleStatus}>Confirm</Button>
                    <Button variant="outline" disabled={busy} onClick={() => setStatusTarget(null)}>Cancel</Button>
                </div>
            )}
            <div className="overflow-hidden rounded-xl bg-[#e6ebf5] shadow-sm">
                <DataTable data={rows} columns={columns} isLoading={customers.loading && !customers.previousData}
                    isError={customers.error} pagination={pagination}
                    onPaginationChange={(next) => handlePaginationChange(next, pageInfo)}
                    hasNextPage={pageInfo?.hasNextPage ?? false}
                    noResultsText={customers.loading ? "Loading customers…" : "No customers found."}
                    SearchOption onSearchChange={changeSearch} />
            </div>
            {deleteTarget && (
                <DeleteAlertModal isOpen itemId={deleteTarget.id} name={`Customer ${deleteTarget.email}`}
                    loadingDelete={deleting} onClose={() => setDeleteTarget(null)} onConfirm={remove} />
            )}
        </section>
    );
}
