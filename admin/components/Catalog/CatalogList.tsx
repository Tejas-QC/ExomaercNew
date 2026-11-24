"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import TableActions from "@/components/CommonComps/TableActions";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { DELETE_BRAND, DELETE_CATEGORY, GET_BRANDS, GET_CATEGORIES, type Brand, type Category, type CursorPage } from "@/graphql/catalog/catalogOperations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import MediaThumbnail from "./MediaThumbnail";

export default function CatalogList({ kind }: { kind: "category" | "brand" }) {
    const category = kind === "category";
    const title = category ? "Categories" : "Brands";
    const singular = category ? "Category" : "Brand";
    const base = category ? "/categories" : "/brands";
    const permission = category ? PERMISSIONS.CATEGORY : PERMISSIONS.BRAND;
    const { user, isLoading } = usePermissionGuard(permission.VIEW);
    const canView = !isLoading && hasPermission(user, permission.VIEW);
    const canEdit = hasPermission(user, permission.EDIT);
    const canDelete = hasPermission(user, permission.DELETE);
    const [search, setSearch] = useState("");
    const [target, setTarget] = useState<Category | Brand | null>(null);
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const changeSearch = useCallback((value: string) => {
        setSearch(value);
        resetPagination();
    }, [resetPagination]);
    const categories = useQuery<{ catalogCategories: Category[] }>(GET_CATEGORIES, {
        skip: !canView || !category, fetchPolicy: "no-cache",
    });
    const brands = useQuery<{ catalogBrands: CursorPage<Brand> }>(GET_BRANDS, {
        skip: !canView || category,
        variables: { search, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
        fetchPolicy: "no-cache",
    });
    const [remove, { loading: deleting }] = useMutation(category ? DELETE_CATEGORY : DELETE_BRAND);
    if (!canView) return null;

    const filter = search.trim().toLowerCase();
    const categoryRows = (categories.data?.catalogCategories ?? []).filter(({ name, slug }) =>
        name.toLowerCase().includes(filter) || slug.includes(filter));
    const brandPage = brands.data?.catalogBrands;

    async function deleteEntry(id: number) {
        try {
            await remove({ variables: { id } });
            toast.success(`${singular} deleted.`);
        } catch (error) {
            toast.error(getGraphQLError(error));
            return;
        }

        try {
            if (category) await categories.refetch();
            else if (brandPage?.data.length === 1 && pagination.pageIndex > 0) resetPagination();
            else await brands.refetch();
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    const columns: ColumnDef<Category | Brand>[] = [
        { id: "image", header: category ? "Image" : "Logo", cell: ({ row }) =>
            <MediaThumbnail image={"image" in row.original ? row.original.image : row.original.logo} /> },
        { id: "name", header: "Name", cell: ({ row: { original: item } }) => (
            <span className="inline-block" style={{ paddingInlineStart: "depth" in item ? Math.min(item.depth, 12) * 14 : 0 }}>
                {"depth" in item && item.depth > 0 && <span aria-hidden="true">↳ </span>}{item.name}
            </span>
        ) },
        { accessorKey: "slug", header: "Slug" },
        ...(category ? [{ accessorKey: "sortOrder", header: "Sort order" }] : []),
        { id: "status", header: "Status", cell: ({ row: { original: item } }) =>
            !item.isActive ? "Inactive" : ("effectiveActive" in item && !item.effectiveActive) ? "Hidden by parent" : "Active" },
        ...(canEdit || canDelete ? [{
            id: "actions",
            header: "Actions",
            cell: ({ row }: { row: { original: Category | Brand } }) => (
                <TableActions editHref={`${base}/${row.original.id}`} showEdit={canEdit} showDelete={canDelete}
                    disabled={deleting} onDelete={() => setTarget(row.original)} />
            ),
        }] : []),
    ];

    return (
        <section className="space-y-5">
            <AdminListHeader title={title}
                description={category ? "Manage your category tree and storefront visibility." : "Manage brands, logos, and storefront visibility."}
                addAction={hasPermission(user, permission.ADD) ? { label: `Add ${singular}`, href: `${base}/add` } : undefined} />
            <DataTable columns={columns} data={category ? categoryRows : brandPage?.data ?? []}
                isLoading={category ? categories.loading : brands.loading && !brands.previousData}
                isError={category ? categories.error : brands.error}
                noResultsText={`No ${title.toLowerCase()} found.`} SearchOption onSearchChange={changeSearch}
                hidePagination={category} hidePerPageCount={category}
                pagination={category ? undefined : pagination} hasNextPage={brandPage?.pageInfo.hasNextPage}
                onPaginationChange={(next) => handlePaginationChange(next, brandPage?.pageInfo)} />
            {target && (
                <DeleteAlertModal isOpen itemId={target.id} name={target.name} loadingDelete={deleting}
                    onClose={() => setTarget(null)} onConfirm={deleteEntry} />
            )}
        </section>
    );
}
