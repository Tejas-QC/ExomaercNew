"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import { Button } from "@/components/ui/button";
import { PRICING_CURRENCIES } from "@/graphql/pricing/pricingOperations";
import { formatMoney } from "@/utils/formatMoney";
import DataTable from "@/components/CommonComps/DataTable";
import SelectField from "@/components/CommonComps/SelectField";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import MediaThumbnail from "@/components/Catalog/MediaThumbnail";
import type { CursorPage } from "@/graphql/catalog/catalogOperations";
import { DELETE_PRODUCT, DELETE_PRODUCTS, GET_PRODUCTS, UPDATE_PRODUCT_STATUSES,
    type ProductRow } from "@/graphql/products/productOperations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import { getGraphQLError } from "@/utils/graphqlError";
import { statuses } from "./productLabels";
import ProductCsvActions from "./ProductCsvActions";

const stockStatusStyles = {
    IN_STOCK: { label: "In stock", color: "bg-green-100 text-green-800" },
    LOW: { label: "Low stock", color: "bg-amber-100 text-amber-800" },
    OUT: { label: "Out of stock", color: "bg-red-100 text-red-700" },
    BACKORDER: { label: "Backorder", color: "bg-amber-100 text-amber-800" },
};

export default function ProductList() {
    const permission = PERMISSIONS.PRODUCT;
    const { user, isLoading } = usePermissionGuard(permission.VIEW);
    const allowed = !isLoading && hasPermission(user, permission.VIEW);
    const [currency, setCurrency] = useState("USD");
    const currencies = useQuery<{ pricingCurrencies: { code: string }[] }>(PRICING_CURRENCIES, { skip: !allowed, fetchPolicy: "no-cache" });
    const [filters, setFilters] = useState({ search: "", status: null as string | null });
    const [target, setTarget] = useState<ProductRow | null>(null);
    const [selected, setSelected] = useState<number[]>([]);
    const [bulkStatus, setBulkStatus] = useState<string | number | null>(null);
    const [deleteSelection, setDeleteSelection] = useState<number[]>([]);
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const search = useCallback((value: string) => {
        setSelected([]);
        setFilters((previous) => ({ ...previous, search: value }));
        resetPagination();
    }, [resetPagination]);
    const result = useQuery<{ catalogProducts: CursorPage<ProductRow> }>(GET_PRODUCTS, {
        skip: !allowed, fetchPolicy: "no-cache",
        variables: { ...filters, currency, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
    });
    const [remove, { loading }] = useMutation(DELETE_PRODUCT);
    const [changeStatuses, { loading: changingStatuses }] = useMutation<{ updateProductStatuses: number }>(UPDATE_PRODUCT_STATUSES);
    const [removeSelected, { loading: deletingSelected }] = useMutation<{ deleteProducts: number }>(DELETE_PRODUCTS);
    if (!allowed) return null;
    const page = result.data?.catalogProducts;
    const rows = page?.data ?? [];
    const selectedRows = rows.filter(({ id }) => selected.includes(id));
    const selectedIds = selectedRows.map(({ id }) => id);
    const allSelected = rows.length > 0 && selectedIds.length === rows.length;
    const edit = hasPermission(user, permission.EDIT);
    const deletable = hasPermission(user, permission.DELETE);
    const bulkDisabled = loading || changingStatuses || deletingSelected || result.loading;

    function refreshAfterBulk() {
        setSelected([]);
        if (pagination.pageIndex > 0) resetPagination();
        else void result.refetch().catch((error) => toast.error(getGraphQLError(error)));
    }

    async function applyStatus() {
        if (!edit || bulkDisabled || !selectedIds.length || !bulkStatus) return;
        try {
            const { data } = await changeStatuses({ variables: { ids: selectedIds, status: bulkStatus } });
            const count = data?.updateProductStatuses ?? 0;
            const label = statuses.find(({ value }) => value === bulkStatus)?.label;
            toast.success(`Set ${count} ${count === 1 ? "product" : "products"} to ${label}.`);
            setBulkStatus(null);
            refreshAfterBulk();
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    async function deleteSelected() {
        if (!deletable || bulkDisabled || !deleteSelection.length) return;
        try {
            const { data } = await removeSelected({ variables: { ids: deleteSelection } });
            const count = data?.deleteProducts ?? 0;
            if (count) toast.success(`Deleted ${count} ${count === 1 ? "product" : "products"}.`);
            else toast.info("The selected products were already deleted.");
            refreshAfterBulk();
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    async function deleteEntry(id: number) {
        try {
            await remove({ variables: { id } });
            setSelected((previous) => previous.filter((item) => item !== id));
            toast.success("Product deleted.");
            if (page?.data.length === 1 && pagination.pageIndex > 0) resetPagination();
            else await result.refetch();
        } catch (error) { toast.error(getGraphQLError(error)); }
    }
    const date = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
    const columns: ColumnDef<ProductRow>[] = [
        { id: "image", header: "Image", cell: ({ row }) => <MediaThumbnail image={row.original.images[0]} /> },
        { id: "name", header: "Name", cell: ({ row: { original } }) => <div className="min-w-32 space-y-1">
            {edit ? <Link href={`/products/${original.id}`} className="font-semibold text-brand-blue-dark hover:underline">{original.name}</Link>
                : <span className="font-semibold">{original.name}</span>}
            <div className="flex flex-wrap items-center gap-2 text-xs">
                {edit && <Link href={`/products/${original.id}`} className="text-brand-blue-dark hover:underline">Edit</Link>}
                {deletable && <button type="button" className="text-destructive hover:underline disabled:opacity-50"
                    aria-label={`Delete ${original.name}`} disabled={bulkDisabled} onClick={() => setTarget(original)}>Delete</button>}
                <span className="text-slate-500">{original.type === "SIMPLE" ? "Simple" : `${original.variantCount} variations`}</span>
            </div>
        </div> },
        { id: "sku", header: "SKU", cell: ({ row: { original } }) => {
            const skus = original.variantSkus;
            if (!skus.length) return "—";
            if (skus.length <= 2) return <ul className="space-y-1 text-xs">{skus.map((sku) => <li key={sku}>{sku}</li>)}</ul>;
            return <details className="min-w-36 text-xs">
                <summary className="cursor-pointer text-brand-blue-dark">{skus.length} variation SKUs</summary>
                <ul className="mt-1 max-h-36 space-y-1 overflow-y-auto">{skus.map((sku) => <li key={sku}>{sku}</li>)}</ul>
            </details>;
        } },
        { id: "price", header: "Price", cell: ({ row: { original } }) => !original.minPrice ? "—"
            : original.minPrice === original.maxPrice || !original.maxPrice ? formatMoney(original.minPrice, original.currency)
                : `${formatMoney(original.minPrice, original.currency)} – ${formatMoney(original.maxPrice, original.currency)}` },
        { id: "stockStatus", header: "Stock Status", cell: ({ row }) => {
            const { label, color } = stockStatusStyles[row.original.stockStatus];
            return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${color}`}>{label}</span>;
        } },
        { accessorKey: "sellableQuantity", header: "Available to sell", cell: ({ row }) => (
            <span className={row.original.sellableQuantity === 0 ? "font-medium text-destructive" : "tabular-nums"}>
                {row.original.sellableQuantity.toLocaleString()}
            </span>
        ) },
        { id: "date", header: "Date", cell: ({ row: { original } }) => <div className="text-xs">
            <p className="font-medium">{statuses.find(({ value }) => value === original.status)?.label}</p>
            <time dateTime={original.updatedAt} className="text-slate-600">{date.format(new Date(original.updatedAt))}</time>
        </div> },
    ];
    if (edit || deletable) columns.unshift({
        id: "select",
        header: () => <input type="checkbox" aria-label="Select all products on this page"
            className="accent-brand-blue" checked={allSelected} disabled={bulkDisabled || !rows.length}
            ref={(checkbox) => { if (checkbox) checkbox.indeterminate = !allSelected && selectedIds.length > 0; }}
            onChange={(event) => setSelected(event.target.checked ? rows.map(({ id }) => id) : [])} />,
        cell: ({ row: { original } }) => <input type="checkbox" aria-label={`Select ${original.name}`}
            className="accent-brand-blue" checked={selected.includes(original.id)} disabled={bulkDisabled}
            onChange={(event) => {
                const checked = event.target.checked;
                setSelected((previous) => checked ? [...previous, original.id] : previous.filter((id) => id !== original.id));
            }} />,
    });

    return <section className="space-y-4">
        <AdminListHeader title="Products" description="Manage your product catalog."
            addAction={hasPermission(user, permission.ADD) ? { label: "Add Product", href: "/products/add" } : undefined} />
        <ProductCsvActions canImport={hasPermission(user, permission.IMPORT)} canExport={hasPermission(user, permission.EXPORT)}
            onImported={refreshAfterBulk} />
        <nav aria-label="Filter products by status" className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5">
            {[{ value: null, label: "All products" }, ...statuses].map(({ value, label }) =>
                <Button key={label} type="button" variant={filters.status === value ? "secondary" : "ghost"} size="sm"
                    className={filters.status === value ? "bg-blue-50 text-brand-blue-dark" : "text-slate-600"}
                    aria-pressed={filters.status === value}
                    onClick={() => { setSelected([]); setFilters((previous) => ({ ...previous, status: value })); resetPagination(); }}>
                    {label}
                </Button>)}
        </nav>
        {selectedIds.length > 0 && (edit || deletable) && <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-white p-3">
            <span className="text-sm font-medium" role="status">{selectedIds.length} selected</span>
            {edit && <>
                <div className="w-44">
                    <SelectField label="Bulk product status" hideLabel value={bulkStatus} options={statuses}
                        onChange={(value) => setBulkStatus(Array.isArray(value) ? null : value)}
                        placeholder="Change status…" disabled={bulkDisabled} />
                </div>
                <Button size="sm" onClick={() => void applyStatus()} disabled={bulkDisabled || !bulkStatus}>
                    {changingStatuses ? "Updating…" : "Apply status"}
                </Button>
            </>}
            {deletable && <Button type="button" variant="destructive" size="icon-sm" disabled={bulkDisabled}
                aria-label="Delete selected products" title="Delete selected products"
                onClick={() => setDeleteSelection(selectedIds)}>
                <Trash2 aria-hidden="true" />
            </Button>}
            <Button type="button" variant="outline" size="icon-sm" aria-label="Clear selection" title="Clear selection"
                disabled={bulkDisabled} onClick={() => setSelected([])}><X aria-hidden="true" /></Button>
        </div>}
        <DataTable data={rows} columns={columns} isLoading={result.loading && !result.previousData}
            isError={result.error} noResultsText="No products found." SearchOption onSearchChange={search}
            searchPlaceholder="Search products…" toolbar={<SelectField label="Display currency" hideLabel value={currency} isClearable={false}
                options={(currencies.data?.pricingCurrencies ?? [{ code: "USD" }]).map(({ code }) => ({ value: code, name: code }))}
                onChange={(value) => { if (typeof value === "string") setCurrency(value); }} />} compact getRowClassName={(row) =>
                (page?.data.indexOf(row) ?? 0) % 2 === 0 ? "bg-slate-50/70" : ""}
            pagination={pagination} hasNextPage={page?.pageInfo.hasNextPage}
            onPaginationChange={(next) => { setSelected([]); handlePaginationChange(next, page?.pageInfo); }} />
        {target && <DeleteAlertModal isOpen itemId={target.id} name={target.name} loadingDelete={loading}
            onClose={() => setTarget(null)} onConfirm={deleteEntry} />}
        {deleteSelection.length > 0 && <DeleteAlertModal isOpen
            name={`${deleteSelection.length} selected ${deleteSelection.length === 1 ? "product" : "products"}`}
            loadingDelete={bulkDisabled} onClose={() => setDeleteSelection([])} onConfirm={deleteSelected} />}
    </section>;
}
