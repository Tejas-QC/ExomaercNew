"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import SelectField from "@/components/CommonComps/SelectField";
import TableActions from "@/components/CommonComps/TableActions";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import MediaThumbnail from "@/components/Catalog/MediaThumbnail";
import type { CursorPage } from "@/graphql/catalog/catalogOperations";
import { DELETE_PRODUCT, GET_PRODUCTS, GET_PRODUCT_CHOICES, type ProductChoices, type ProductRow } from "@/graphql/products/productOperations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import { getGraphQLError } from "@/utils/graphqlError";
import { statuses } from "./productLabels";
import ProductCsvActions from "./ProductCsvActions";

export default function ProductList() {
    const permission = PERMISSIONS.PRODUCT;
    const { user, isLoading } = usePermissionGuard(permission.VIEW);
    const allowed = !isLoading && hasPermission(user, permission.VIEW);
    const [filters, setFilters] = useState({ search: "", status: null as string | number | null,
        brandId: null as string | number | null, categoryId: null as string | number | null });
    const [target, setTarget] = useState<ProductRow | null>(null);
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const search = useCallback((value: string) => {
        setFilters((previous) => ({ ...previous, search: value }));
        resetPagination();
    }, [resetPagination]);
    const choices = useQuery<ProductChoices>(GET_PRODUCT_CHOICES, { skip: !allowed });
    const result = useQuery<{ catalogProducts: CursorPage<ProductRow> }>(GET_PRODUCTS, {
        skip: !allowed, fetchPolicy: "no-cache",
        variables: { ...filters, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
    });
    const [remove, { loading }] = useMutation(DELETE_PRODUCT);
    if (!allowed) return null;
    const page = result.data?.catalogProducts;
    const edit = hasPermission(user, permission.EDIT);
    const deletable = hasPermission(user, permission.DELETE);
    async function deleteEntry(id: number) {
        try {
            await remove({ variables: { id } });
            toast.success("Product deleted.");
            if (page?.data.length === 1 && pagination.pageIndex > 0) resetPagination();
            else await result.refetch();
        } catch (error) { toast.error(getGraphQLError(error)); }
    }
    const fields = [
        { key: "brandId", label: "Brand", options: choices.data?.catalogProductBrands },
        { key: "categoryId", label: "Category", options: choices.data?.catalogProductCategories },
    ] as const;
    const columns: ColumnDef<ProductRow>[] = [
        { id: "image", header: "Image", cell: ({ row }) => <MediaThumbnail image={row.original.images[0]} /> },
        { id: "name", header: "Product", cell: ({ row }) => <div className="min-w-32 space-y-0.5 py-1">
            {edit ? <Link href={`/products/${row.original.id}`} className="font-semibold text-brand-blue-dark hover:underline">{row.original.name}</Link>
                : <span className="font-semibold">{row.original.name}</span>}
            <div className="text-xs text-slate-600">{row.original.slug}</div>
        </div> },
        { id: "brand", header: "Brand", cell: ({ row }) => row.original.brand?.name ?? "—" },
        { id: "type", header: "Type", cell: ({ row }) => row.original.type === "SIMPLE" ? "Simple" : "Variable" },
        { id: "status", header: "Status", cell: ({ row }) => {
            const status = row.original.status;
            const palette = status === "PUBLISHED" ? "bg-emerald-50 text-emerald-800"
                : status === "DRAFT" ? "bg-amber-50 text-amber-900" : "bg-slate-100 text-slate-700";
            return <span className={`rounded-full px-2 py-1 text-xs font-medium ${palette}`}>
                {statuses.find(({ value }) => value === status)?.label}
            </span>;
        } },
        { accessorKey: "variantCount", header: "Variants" },
        ...(edit || deletable ? [{ id: "actions", header: "Actions", cell: ({ row }: { row: { original: ProductRow } }) =>
            <TableActions editHref={`/products/${row.original.id}`} showEdit={edit} showDelete={deletable}
                onDelete={() => setTarget(row.original)} disabled={loading} /> }] : []),
    ];

    return <section className="space-y-5">
        <AdminListHeader title="Products" description="Manage products, SKUs, pricing, and images."
            addAction={hasPermission(user, permission.ADD) ? { label: "Add Product", href: "/products/add" } : undefined} />
        <ProductCsvActions canImport={hasPermission(user, permission.IMPORT)} canExport={hasPermission(user, permission.EXPORT)}
            onImported={() => { if (pagination.pageIndex > 0) resetPagination(); else void result.refetch().catch((error) => toast.error(getGraphQLError(error))); }} />
        <DataTable data={page?.data ?? []} columns={columns} isLoading={result.loading && !result.previousData}
            isError={result.error || choices.error} noResultsText="No products found." SearchOption onSearchChange={search}
            searchPlaceholder="Search by product name, SKU, or barcode"
            toolbar={<div className="space-y-3">
                <nav aria-label="Filter products by status" className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                    {[{ value: null, label: "All products" }, ...statuses].map(({ value, label }) =>
                        <button type="button" key={label} aria-pressed={filters.status === value}
                            className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-brand-blue aria-pressed:bg-white aria-pressed:text-brand-blue-dark aria-pressed:shadow-sm"
                            onClick={() => { setFilters((previous) => ({ ...previous, status: value })); resetPagination(); }}>
                            {label}
                        </button>)}
                </nav>
                <div className="grid gap-3 sm:grid-cols-2">
                    {fields.map(({ key, label, options }) => <SelectField key={key} label={label} value={filters[key]} options={options}
                        placeholder={key === "brandId" ? "All brands" : "All categories"} onChange={(value) => {
                            setFilters((previous) => ({ ...previous, [key]: Array.isArray(value) ? null : value }));
                            resetPagination();
                        }} />)}
                </div>
            </div>}
            pagination={pagination} hasNextPage={page?.pageInfo.hasNextPage}
            onPaginationChange={(next) => handlePaginationChange(next, page?.pageInfo)} />
        {target && <DeleteAlertModal isOpen itemId={target.id} name={target.name} loadingDelete={loading}
            onClose={() => setTarget(null)} onConfirm={deleteEntry} />}
    </section>;
}
