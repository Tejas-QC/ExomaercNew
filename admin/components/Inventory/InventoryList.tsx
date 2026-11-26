"use client";

import { useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { ArrowLeftRight, Bell, PackagePlus } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import DataTable from "@/components/CommonComps/DataTable";
import SelectField from "@/components/CommonComps/SelectField";
import TableActions from "@/components/CommonComps/TableActions";
import { Button } from "@/components/ui/button";
import type { CursorPage } from "@/graphql/catalog/catalogOperations";
import { INVENTORY_STOCK, STOCK_LOCATIONS, type StockLocation, type StockRow } from "@/graphql/inventory/inventoryOperations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import type { StockAction } from "./StockActionForm";

const levels = [
    { value: "IN_STOCK", label: "In stock" },
    { value: "LOW", label: "Low stock" },
    { value: "OUT", label: "Out of stock" },
];

export default function InventoryList({ initialLocationId = null }: { initialLocationId?: number | null }) {
    const permission = PERMISSIONS.INVENTORY;
    const { user, isLoading } = usePermissionGuard(permission.VIEW);
    const allowed = !isLoading && hasPermission(user, permission.VIEW);
    const [selectedLocation, setSelectedLocation] = useState<number | null>(initialLocationId);
    const [search, setSearch] = useState("");
    const [level, setLevel] = useState<string | number | null>(null);
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const changeSearch = useCallback((value: string) => {
        setSearch(value);
        resetPagination();
    }, [resetPagination]);
    const locationsQuery = useQuery<{ stockLocations: StockLocation[] }>(STOCK_LOCATIONS, { skip: !allowed, fetchPolicy: "no-cache" });
    const locations = locationsQuery.data?.stockLocations ?? [];
    const location = locations.find(({ id }) => id === selectedLocation) ??
        locations.find(({ code, isActive }) => code === "MAIN" && isActive) ??
        locations.find(({ isActive }) => isActive) ?? locations[0];
    const result = useQuery<{ inventoryStock: CursorPage<StockRow> }>(INVENTORY_STOCK, {
        skip: !allowed || !location, fetchPolicy: "no-cache",
        variables: { locationId: location?.id, search, level, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
    });
    if (!allowed) return null;

    const adjust = Boolean(location?.isActive && hasPermission(user, permission.ADJUST));
    const transfer = Boolean(location?.isActive && hasPermission(user, permission.TRANSFER) &&
        locations.some(({ id, isActive }) => isActive && id !== location.id));
    const page = result.data?.inventoryStock;

    const actionHref = (row: StockRow, action: StockAction) => `/inventory/${location?.id}/${row.id}/${action}`;

    const columns: ColumnDef<StockRow>[] = [
        { accessorKey: "productName", header: "Product" },
        { accessorKey: "sku", header: "SKU" },
        { id: "barcode", header: "Barcode", cell: ({ row }) => row.original.barcode ?? "—" },
        { accessorKey: "onHandQuantity", header: "On hand" },
        { accessorKey: "reservedQuantity", header: "Reserved" },
        { id: "available", header: "Available to sell", cell: ({ row: { original } }) => {
            const quantity = original.sellableQuantity;
            const low = quantity > 0 && original.lowStockThreshold !== null && quantity <= original.lowStockThreshold;
            return <span className={quantity === 0 ? "font-medium text-destructive" : low ? "font-medium text-amber-800" : "tabular-nums"}>
                {quantity}{low && " · Low"}
            </span>;
        } },
        { id: "threshold", header: "Low-stock threshold", cell: ({ row }) => row.original.lowStockThreshold ?? "—" },
    ];
    if (adjust || transfer) columns.push({
        id: "actions", header: "Actions", cell: ({ row: { original } }) => <TableActions showDelete={false} showEdit={false}>
            {adjust && <Button type="button" size="icon-sm" variant="outline" aria-label={`Adjust stock for ${original.sku}`}
                title="Adjust stock" nativeButton={false} render={<Link href={actionHref(original, "adjust")} />}>
                <PackagePlus aria-hidden="true" />
            </Button>}
            {transfer && <Button type="button" size="icon-sm" variant="outline" aria-label={`Transfer stock for ${original.sku}`}
                title="Transfer stock" nativeButton={false} render={<Link href={actionHref(original, "transfer")} />}>
                <ArrowLeftRight aria-hidden="true" />
            </Button>}
            {adjust && <Button type="button" size="icon-sm" variant="outline" aria-label={`Set low-stock threshold for ${original.sku}`}
                title="Set low-stock threshold" nativeButton={false} render={<Link href={actionHref(original, "threshold")} />}>
                <Bell aria-hidden="true" />
            </Button>}
        </TableActions>,
    });

    return <section className="space-y-4">
        <AdminListHeader title="Inventory" description="Track and manage stock by SKU and location."
            breadcrumb={<Breadcrumb items={[{ label: "Dashboard", href: "/" }, { label: "Inventory" }]} />} />
        <DataTable columns={columns} data={page?.data ?? []} isLoading={locationsQuery.loading || result.loading}
            isError={locationsQuery.error || result.error} noResultsText={location ? "No stock items found." : "Add a stock location to view inventory."}
            SearchOption searchPlaceholder="Search by name, SKU, or barcode…" onSearchChange={changeSearch}
            toolbar={<div className="grid gap-2 sm:grid-cols-[12rem_10rem]">
                <SelectField label="Stock location" hideLabel value={location?.id ?? null} isClearable={false}
                    options={locations.map(({ id, name, code }) => ({ id, name, code }))}
                    onChange={(value) => {
                        setSelectedLocation(typeof value === "number" ? value : null);
                        resetPagination();
                    }} />
                <SelectField label="Stock level" hideLabel value={level} options={levels} placeholder="All stock levels"
                    onChange={(value) => {
                        setLevel(Array.isArray(value) ? null : value);
                        resetPagination();
                    }} />
            </div>}
            pagination={pagination} hasNextPage={page?.pageInfo.hasNextPage}
            onPaginationChange={(next) => handlePaginationChange(next, page?.pageInfo)} />
    </section>;
}
