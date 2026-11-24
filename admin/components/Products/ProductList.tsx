"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/CommonComps/DataTable";
import SelectField from "@/components/CommonComps/SelectField";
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
    const date = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
    const columns: ColumnDef<ProductRow>[] = [
        { id: "image", header: "Image", cell: ({ row }) => <MediaThumbnail image={row.original.images[0]} /> },
        { id: "name", header: "Name", cell: ({ row: { original } }) => <div className="min-w-32 space-y-1">
            {edit ? <Link href={`/products/${original.id}`} className="font-semibold text-brand-blue-dark hover:underline">{original.name}</Link>
                : <span className="font-semibold">{original.name}</span>}
            <div className="flex flex-wrap items-center gap-2 text-xs">
                {edit && <Link href={`/products/${original.id}`} className="text-brand-blue-dark hover:underline">Edit</Link>}
                {deletable && <button type="button" className="text-red-700 hover:underline disabled:opacity-50"
                    aria-label={`Delete ${original.name}`} disabled={loading} onClick={() => setTarget(original)}>Delete</button>}
                <span className="text-slate-500">{original.type === "SIMPLE" ? "Simple" : `${original.variantCount} variations`}</span>
            </div>
        </div> },
        { id: "sku", header: "SKU", cell: ({ row }) => row.original.sku || "—" },
        { id: "price", header: "Price", cell: ({ row: { original } }) => !original.minPrice ? "—"
            : original.minPrice === original.maxPrice ? original.minPrice : `${original.minPrice} – ${original.maxPrice}` },
        { id: "categories", header: "Categories", cell: ({ row }) => <div className="max-w-56 whitespace-normal">
            {row.original.categories.map(({ name }) => name).join(", ") || "—"}
        </div> },
        { id: "brand", header: "Brand", cell: ({ row }) => row.original.brand?.name ?? "—" },
        { id: "date", header: "Date", cell: ({ row: { original } }) => <div className="text-xs">
            <p className="font-medium">{statuses.find(({ value }) => value === original.status)?.label}</p>
            <time dateTime={original.updatedAt} className="text-slate-600">{date.format(new Date(original.updatedAt))}</time>
        </div> },
    ];

    return <section className="space-y-3">
        <ProductCsvActions canImport={hasPermission(user, permission.IMPORT)} canExport={hasPermission(user, permission.EXPORT)}
            heading={<>
                <h1 className="mr-1 text-2xl font-normal tracking-tight">Products</h1>
                {hasPermission(user, permission.ADD) &&
                    <Button variant="outline" size="sm" className="rounded-sm" nativeButton={false} render={<Link href="/products/add" />}>Add New</Button>}
            </>}
            onImported={() => { if (pagination.pageIndex > 0) resetPagination(); else void result.refetch().catch((error) => toast.error(getGraphQLError(error))); }} />
        <nav aria-label="Filter products by status" className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1 text-sm">
            {[{ value: null, label: "All" }, ...statuses].map(({ value, label }, index) =>
                <div key={label} className="flex items-center gap-2">
                    {index > 0 && <span aria-hidden="true" className="text-slate-400">|</span>}
                    <button type="button" aria-pressed={filters.status === value}
                        className="rounded-sm text-brand-blue-dark hover:underline focus-visible:outline-2 focus-visible:outline-brand-blue aria-pressed:font-semibold aria-pressed:text-slate-900"
                        onClick={() => { setFilters((previous) => ({ ...previous, status: value })); resetPagination(); }}>
                        {label}
                    </button>
                </div>)}
        </nav>
        <DataTable data={page?.data ?? []} columns={columns} isLoading={result.loading && !result.previousData}
            isError={result.error || choices.error} noResultsText="No products found." SearchOption onSearchChange={search}
            searchPlaceholder="Search products…" compact getRowClassName={(row) =>
                (page?.data.indexOf(row) ?? 0) % 2 === 0 ? "bg-slate-50/70" : ""}
            toolbar={<div className="grid w-full gap-2 min-[500px]:w-auto min-[500px]:grid-cols-[10rem_10rem]">
                {fields.map(({ key, label, options }) => <SelectField key={key} label={label} hideLabel value={filters[key]} options={options}
                    placeholder={key === "brandId" ? "All brands" : "All categories"} onChange={(value) => {
                        setFilters((previous) => ({ ...previous, [key]: Array.isArray(value) ? null : value }));
                        resetPagination();
                    }} />)}
            </div>}
            pagination={pagination} hasNextPage={page?.pageInfo.hasNextPage}
            onPaginationChange={(next) => handlePaginationChange(next, page?.pageInfo)} />
        {target && <DeleteAlertModal isOpen itemId={target.id} name={target.name} loadingDelete={loading}
            onClose={() => setTarget(null)} onConfirm={deleteEntry} />}
    </section>;
}
