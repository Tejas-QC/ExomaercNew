"use client";

import { useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState } from "react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import DataTable from "@/components/CommonComps/DataTable";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import type { CursorPage } from "@/graphql/catalog/catalogOperations";
import { STOCK_HISTORY, STOCK_LOCATIONS, type StockLocation, type StockMovement } from "@/graphql/inventory/inventoryOperations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";

const types = [
    { value: "OPENING", label: "Opening stock" }, { value: "RECEIPT", label: "Receipt" }, { value: "ADJUSTMENT", label: "Adjustment" },
    { value: "TRANSFER_OUT", label: "Transfer out" }, { value: "TRANSFER_IN", label: "Transfer in" }, { value: "RESERVE", label: "Reserve" },
    { value: "RELEASE", label: "Release" }, { value: "EXPIRE", label: "Expire" }, { value: "COMMIT", label: "Commit" },
];
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const signed = (value: number) => value > 0 ? `+${value}` : String(value);
const columns: ColumnDef<StockMovement>[] = [
    { id: "createdAt", header: "Date (UTC)", cell: ({ row }) => date.format(new Date(row.original.createdAt)) },
    { accessorKey: "sku", header: "SKU" },
    { accessorKey: "productName", header: "Product" },
    { accessorKey: "locationName", header: "Location" },
    { id: "type", header: "Movement", cell: ({ row }) => types.find(({ value }) => value === row.original.movementType)?.label },
    { id: "physical", header: "On-hand change", cell: ({ row }) => signed(row.original.onHandDelta) },
    { id: "held", header: "Reserved change", cell: ({ row }) => signed(row.original.reservedDelta) },
    { accessorKey: "onHandAfter", header: "On hand after" },
    { accessorKey: "reservedAfter", header: "Reserved after" },
    { id: "reason", header: "Reason / Reference", cell: ({ row }) => <div className="max-w-56 break-words whitespace-normal">
        {row.original.reason || "—"}
        {row.original.reference && <div className="text-xs text-brand-text-subtle">{row.original.reference}</div>}
    </div> },
    { id: "actor", header: "By", cell: ({ row }) => row.original.performedBy || "System" },
];

export default function StockHistory() {
    const permission = PERMISSIONS.INVENTORY.HISTORY;
    const { user, isLoading } = usePermissionGuard(permission);
    const allowed = !isLoading && hasPermission(user, permission);
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState({ locationId: null as number | null, type: null as string | number | null, from: "", to: "" });
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const changeSearch = useCallback((value: string) => { setSearch(value); resetPagination(); }, [resetPagination]);
    const locations = useQuery<{ stockLocations: StockLocation[] }>(STOCK_LOCATIONS, { skip: !allowed, fetchPolicy: "no-cache" });
    const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to);
    const result = useQuery<{ inventoryHistory: CursorPage<StockMovement> }>(STOCK_HISTORY, {
        skip: !allowed || invalidRange, fetchPolicy: "no-cache",
        variables: { ...filters, search, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
    });
    if (!allowed) return null;
    const page = result.data?.inventoryHistory;

    return <section className="space-y-4">
        <AdminListHeader title="Stock History" description="Review stock movements by SKU and location."
            breadcrumb={<Breadcrumb items={[{ label: "Dashboard", href: "/" }, { label: "Stock History" }]} />} />
        <DataTable columns={columns} data={invalidRange ? [] : page?.data ?? []}
            isLoading={result.loading} isError={result.error || locations.error}
            noResultsText={invalidRange ? "The end date must be on or after the start date." : "No stock movements found."}
            SearchOption searchPlaceholder="Search by SKU or name…" onSearchChange={changeSearch}
            toolbar={<div className="grid items-end gap-2 sm:grid-cols-2 xl:grid-cols-4">
                <SelectField label="Location" value={filters.locationId} placeholder="All locations"
                    options={locations.data?.stockLocations.map(({ id, name, code }) => ({ id, name, code }))}
                    onChange={(value) => {
                        setFilters((previous) => ({ ...previous, locationId: typeof value === "number" ? value : null }));
                        resetPagination();
                    }} />
                <SelectField label="Movement" value={filters.type} options={types} placeholder="All movements"
                    onChange={(value) => {
                        setFilters((previous) => ({ ...previous, type: Array.isArray(value) ? null : value }));
                        resetPagination();
                    }} />
                {(["from", "to"] as const).map((key) => <InputField key={key} label={key === "from" ? "From" : "To"}
                    type="date" value={filters[key]} onChange={(event) => {
                        setFilters((previous) => ({ ...previous, [key]: event.target.value }));
                        resetPagination();
                    }} />)}
            </div>}
            pagination={pagination} hasNextPage={page?.pageInfo.hasNextPage}
            onPaginationChange={(next) => handlePaginationChange(next, page?.pageInfo)} />
    </section>;
}
