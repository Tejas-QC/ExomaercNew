"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import TableActions from "@/components/CommonComps/TableActions";
import TextareaField from "@/components/CommonComps/TextareaField";
import { SAVE_LOCATION, STOCK_LOCATIONS, type StockLocation } from "@/graphql/inventory/inventoryOperations";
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
    const [form, setForm] = useState<(Omit<StockLocation, "id"> & { id?: number }) | null>(null);
    if (!allowed) return null;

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

    const columns: ColumnDef<StockLocation>[] = [
        { accessorKey: "code", header: "Code" },
        { accessorKey: "name", header: "Name" },
        { accessorKey: "description", header: "Description" },
        { id: "status", header: "Status", cell: ({ row }) => row.original.isActive ? "Active" : "Inactive" },
        { id: "actions", header: "Actions", cell: ({ row }) => <TableActions showDelete={false} disabled={loading}
            onEdit={() => setForm(row.original)} /> },
    ];

    return <section className="space-y-4">
        <AdminListHeader title="Stock Locations" description="Manage the locations where you hold stock."
            addAction={{ label: "Add Location", onClick: () => setForm(emptyForm), disabled: loading }} />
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
        <DataTable columns={columns} data={result.data?.stockLocations ?? []} isLoading={result.loading}
            isError={result.error} noResultsText="No stock locations found." />
    </section>;
}
