"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState, type FormEvent } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import DataTable from "@/components/CommonComps/DataTable";
import FormActions from "@/components/CommonComps/FormActions";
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

export default function StockLocations() {
    const permission = PERMISSIONS.INVENTORY.LOCATIONS;
    const { user, isLoading } = usePermissionGuard(permission);
    const allowed = !isLoading && hasPermission(user, permission);
    const result = useQuery<{ stockLocations: StockLocation[] }>(STOCK_LOCATIONS, { skip: !allowed, fetchPolicy: "no-cache" });
    const [save, { loading }] = useMutation(SAVE_LOCATION);
    const [remove, { loading: deleting }] = useMutation(DELETE_LOCATION);
    const [form, setForm] = useState<(Omit<StockLocation, "id"> & { id?: number }) | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StockLocation | null>(null);
    const [search, setSearch] = useState("");
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
    const changeSearch = useCallback((value: string) => {
        setSearch(value.trim().toLowerCase());
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    }, []);
    if (!allowed) return null;

    const matches = (result.data?.stockLocations ?? []).filter(({ code, name, description }) =>
        [code, name, description ?? ""].some((value) => value.toLowerCase().includes(search)));
    const pageIndex = Math.min(pagination.pageIndex, Math.max(0, Math.ceil(matches.length / pagination.pageSize) - 1));
    const first = pageIndex * pagination.pageSize;
    const busy = loading || deleting;

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (!form || loading) return;
        try {
            const { id, code, name, description, isActive } = form;
            await save({ variables: { input: { id, code, name, description, isActive } } });
            setForm(null);
            toast.success(id ? "Stock location updated." : "Stock location created.");
            void result.refetch().catch((error) => toast.error(getGraphQLError(error)));
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    async function deleteLocation(id: number) {
        try {
            await remove({ variables: { id } });
            if (form?.id === id) setForm(null);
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
        { id: "actions", header: "Actions", cell: ({ row }) => <TableActions showDelete={row.original.code !== "MAIN"} disabled={busy}
            onEdit={() => setForm(row.original)} onDelete={() => setDeleteTarget(row.original)} /> },
    ];

    return <section className="space-y-4">
        <AdminListHeader title="Stock Locations" description="Manage the locations where you hold stock."
            breadcrumb={<Breadcrumb items={[{ label: "Dashboard", href: "/" }, { label: "Stock Locations" }]} />}
            addAction={{ label: "Add Location", onClick: () => setForm(emptyForm), disabled: busy }} />
        {form && <form onSubmit={submit} className="space-y-4 rounded-lg border bg-background p-5 shadow-sm">
            <h2 className="text-base font-semibold">{form.id ? "Edit Location" : "Add Location"}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                <InputField label="Name" required value={form.name} disabled={loading}
                    onChange={(event) => setForm({ ...form, name: event.target.value })} />
                <InputField label="Code" required value={form.code} disabled={loading} readOnly={form.id !== undefined && form.code === "MAIN"}
                    onChange={(event) => setForm({ ...form, code: event.target.value })} />
                <SelectField label="Status" isClearable={false} disabled={loading} value={form.isActive ? "active" : "inactive"}
                    options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]}
                    onChange={(value) => setForm({ ...form, isActive: value === "active" })} />
            </div>
            <TextareaField label="Description" value={form.description ?? ""} disabled={loading}
                onChange={(event) => setForm({ ...form, description: event.target.value })} />
            <FormActions name="Location" isEdit={Boolean(form.id)} isLoading={loading} onCancel={() => setForm(null)}
                submitDisabled={!form.name.trim() || !form.code.trim()} />
        </form>}
        <DataTable columns={columns} data={matches.slice(first, first + pagination.pageSize)}
            isLoading={result.loading && !result.previousData}
            isError={result.error} noResultsText="No stock locations found."
            SearchOption searchPlaceholder="Search locations…" onSearchChange={changeSearch}
            pagination={{ ...pagination, pageIndex }} hasNextPage={first + pagination.pageSize < matches.length}
            onPaginationChange={(next) => setPagination({ ...next, pageIndex: next.pageSize === pagination.pageSize ? next.pageIndex : 0 })} />
        {deleteTarget && <DeleteAlertModal isOpen loadingDelete={busy} itemId={deleteTarget.id} name={deleteTarget.name}
            onConfirm={deleteLocation} onClose={() => setDeleteTarget(null)} />}
    </section>;
}
