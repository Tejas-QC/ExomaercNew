"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import DataTable from "@/components/CommonComps/DataTable";
import AdminRecordEditor from "@/components/CommonComps/AdminRecordEditor";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import TableActions from "@/components/CommonComps/TableActions";
import TextareaField from "@/components/CommonComps/TextareaField";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { DELETE_LOCATION, SAVE_LOCATION, STOCK_LOCATIONS, type StockLocation } from "@/graphql/inventory/inventoryOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";

const emptyForm = { code: "", name: "", description: "", isActive: true } satisfies Omit<StockLocation, "id">;

export default function StockLocations({ editorId }: { editorId?: number | "add" }) {
    const permission = PERMISSIONS.INVENTORY.LOCATIONS;
    const { user, isLoading } = usePermissionGuard(permission);
    const allowed = !isLoading && hasPermission(user, permission);
    const result = useQuery<{ stockLocations: StockLocation[] }>(STOCK_LOCATIONS, { skip: !allowed || editorId !== undefined, fetchPolicy: "no-cache" });
    const [remove, { loading: deleting }] = useMutation(DELETE_LOCATION);
    const [deleteTarget, setDeleteTarget] = useState<StockLocation | null>(null);
    const [search, setSearch] = useState("");
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
    const changeSearch = useCallback((value: string) => {
        setSearch(value.trim().toLowerCase());
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    }, []);
    if (!allowed) return null;

    if (editorId !== undefined) return <AdminRecordEditor<Omit<StockLocation, "id"> & { id?: number }>
        id={editorId === "add" ? undefined : editorId} name="Location" parentLabel="Stock Locations" parentHref="/stock-locations"
        query={STOCK_LOCATIONS} queryKey="stockLocations" mutation={SAVE_LOCATION} empty={emptyForm}
        toInput={({ id, code, name, description, isActive }) => ({ id, code, name, description, isActive })}
        fields={(form, update) => <>
            <InputField label="Name" required value={form.name} onChange={(event) => update({ name: event.target.value })} />
            <InputField label="Code" required value={form.code} readOnly={form.id !== undefined && form.code === "MAIN"}
                onChange={(event) => update({ code: event.target.value })} />
            <SelectField label="Status" isClearable={false} value={form.isActive ? "active" : "inactive"}
                options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]}
                onChange={(value) => update({ isActive: value === "active" })} />
            <div className="sm:col-span-2"><TextareaField label="Description" value={form.description ?? ""}
                onChange={(event) => update({ description: event.target.value })} /></div>
        </>} />;

    const matches = (result.data?.stockLocations ?? []).filter(({ code, name, description }) =>
        [code, name, description ?? ""].some((value) => value.toLowerCase().includes(search)));
    const pageIndex = Math.min(pagination.pageIndex, Math.max(0, Math.ceil(matches.length / pagination.pageSize) - 1));
    const first = pageIndex * pagination.pageSize;
    async function deleteLocation(id: number) {
        try {
            await remove({ variables: { id } });
            setPagination({ ...pagination, pageIndex: matches.length - first === 1 ? Math.max(0, pageIndex - 1) : pageIndex });
            toast.success("Stock location deleted.");
        } catch (error) {
            toast.error(getGraphQLError(error));
            throw error;
        }
        void result.refetch().catch((error) => toast.error(getGraphQLError(error)));
    }

    const columns: ColumnDef<StockLocation>[] = [
        { accessorKey: "code", header: "Code" },
        { accessorKey: "name", header: "Name" },
        { accessorKey: "description", header: "Description" },
        { id: "status", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
        { id: "actions", header: "Actions", cell: ({ row }) => <TableActions showDelete={row.original.code !== "MAIN"} disabled={deleting}
            editHref={`/stock-locations/${row.original.id}`} onDelete={() => setDeleteTarget(row.original)} /> },
    ];

    return <section className="space-y-4">
        <AdminListHeader title="Stock Locations" description="Manage the locations where you hold stock."
            breadcrumb={<Breadcrumb items={[{ label: "Dashboard", href: "/" }, { label: "Stock Locations" }]} />}
            addAction={{ label: "Add Location", href: "/stock-locations/add" }} />
        <DataTable columns={columns} data={matches.slice(first, first + pagination.pageSize)}
            isLoading={result.loading && !result.previousData}
            isError={result.error} noResultsText="No stock locations found."
            SearchOption searchPlaceholder="Search locations…" onSearchChange={changeSearch}
            pagination={{ ...pagination, pageIndex }} hasNextPage={first + pagination.pageSize < matches.length}
            onPaginationChange={(next) => setPagination({ ...next, pageIndex: next.pageSize === pagination.pageSize ? next.pageIndex : 0 })} />
        {deleteTarget && <DeleteAlertModal isOpen loadingDelete={deleting} itemId={deleteTarget.id} name={deleteTarget.name}
            onConfirm={deleteLocation} onClose={() => setDeleteTarget(null)} />}
    </section>;
}
