"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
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
import { statuses } from "./ProductEditor";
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
        { key: "status", label: "Status", options: statuses },
        { key: "brandId", label: "Brand", options: choices.data?.catalogProductBrands },
        { key: "categoryId", label: "Category", options: choices.data?.catalogProductCategories },
    ] as const;
    const columns: ColumnDef<ProductRow>[] = [
        { id: "image", header: "Image", cell: ({ row }) => <MediaThumbnail image={row.original.images[0]} /> },
        { accessorKey: "name", header: "Name" },
        { id: "brand", header: "Brand", cell: ({ row }) => row.original.brand?.name ?? "—" },
        { accessorKey: "type", header: "Type" },
        { accessorKey: "status", header: "Status" },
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
        <div className="grid gap-4 rounded-lg border bg-white p-4 sm:grid-cols-3">
            {fields.map(({ key, label, options }) => <SelectField key={key} label={label} value={filters[key]} options={options}
                placeholder={`All ${label.toLowerCase()}`} onChange={(value) => {
                    setFilters((previous) => ({ ...previous, [key]: Array.isArray(value) ? null : value }));
                    resetPagination();
                }} />)}
        </div>
        <DataTable data={page?.data ?? []} columns={columns} isLoading={result.loading && !result.previousData}
            isError={result.error || choices.error} noResultsText="No products found." SearchOption onSearchChange={search}
            pagination={pagination} hasNextPage={page?.pageInfo.hasNextPage}
            onPaginationChange={(next) => handlePaginationChange(next, page?.pageInfo)} />
        {target && <DeleteAlertModal isOpen itemId={target.id} name={target.name} loadingDelete={loading}
            onClose={() => setTarget(null)} onConfirm={deleteEntry} />}
    </section>;
}
