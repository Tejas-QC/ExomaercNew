"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import TableActions from "@/components/CommonComps/TableActions";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { Button } from "@/components/ui/button";
import { DELETE_MEDIA, MEDIA_ASSETS, type CursorPage, type MediaAsset } from "@/graphql/catalog/catalogOperations";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import MediaThumbnail from "./MediaThumbnail";

export default function MediaLibrary() {
    const { user, isLoading } = usePermissionGuard(PERMISSIONS.MEDIA.VIEW);
    const allowed = !isLoading && hasPermission(user, PERMISSIONS.MEDIA.VIEW);
    const [search, setSearch] = useState("");
    const [tag, setTag] = useState<{ name: string; slug: string } | null>(null);
    const [target, setTarget] = useState<MediaAsset | null>(null);
    const { pagination, cursors, resetPagination, handlePaginationChange } = useCursorPagination();
    const changeSearch = useCallback((value: string) => {
        setSearch(value);
        resetPagination();
    }, [resetPagination]);
    const assets = useQuery<{ mediaAssets: CursorPage<MediaAsset> }>(MEDIA_ASSETS, {
        skip: !allowed,
        fetchPolicy: "no-cache",
        variables: { search, tag: tag?.slug ?? null, first: pagination.pageSize, after: cursors[pagination.pageIndex] ?? null },
    });
    const [remove, { loading: deleting }] = useMutation(DELETE_MEDIA);
    if (!allowed) return null;

    const current = assets.data?.mediaAssets;
    const rows = current?.data ?? [];
    async function deleteAsset(id: number) {
        try {
            await remove({ variables: { id } });
            setTarget(null);
            toast.success("Image deleted.");
            if (rows.length === 1 && pagination.pageIndex > 0) resetPagination();
            else await assets.refetch();
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }
    const canDelete = hasPermission(user, PERMISSIONS.MEDIA.DELETE);
    const columns: ColumnDef<MediaAsset>[] = [
        { id: "preview", header: "Preview", cell: ({ row }) => <MediaThumbnail image={row.original}
            removeLabel={`Delete ${row.original.originalFilename} from Media Library`}
            onRemove={canDelete ? () => setTarget(row.original) : undefined} removeDisabled={deleting} /> },
        { accessorKey: "id", header: "Media ID" },
        { accessorKey: "originalFilename", header: "Filename" },
        { accessorKey: "altText", header: "Alt text", cell: ({ row }) => row.original.altText || "—" },
        { id: "size", header: "Dimensions and size", cell: ({ row }) =>
            `${row.original.width} × ${row.original.height} · ${Math.ceil(row.original.sizeBytes / 1024)} KB` },
        { id: "tags", header: "Tags", cell: ({ row }) => (
            <div className="flex max-w-64 flex-wrap gap-1">
                {row.original.tags.map((item) => (
                    <Button key={item.slug} size="sm" variant="outline" onClick={() => { setTag(item); resetPagination(); }}>
                        {item.name}
                    </Button>
                ))}
                {row.original.tags.length === 0 && "—"}
            </div>
        ) },
        { id: "references", header: "Used by", cell: ({ row }) => (
            <div className="max-w-64 whitespace-normal">
                {[...row.original.categoryImages.map(({ name }) => `Category: ${name}`),
                    ...row.original.brandLogos.map(({ name }) => `Brand: ${name}`),
                    ...row.original.productImages.map(({ name }) => `Product: ${name}`),
                    ...row.original.variantImages.map(({ name }) => `Variant: ${name}`)].join(", ") || "—"}
            </div>
        ) },
        { id: "actions", header: "Actions", cell: ({ row }) => (
            <TableActions editHref={`/media/${row.original.id}`}
                showEdit={hasPermission(user, PERMISSIONS.MEDIA.EDIT)}
                showDelete={false} />
        ) },
    ];

    return (
        <section className="space-y-5">
            <AdminListHeader title="Media Library" description="Upload and reuse catalog images."
                addAction={hasPermission(user, PERMISSIONS.MEDIA.ADD) ? { label: "Upload Images", href: "/media/add" } : undefined} />
            {tag && <Button variant="outline" onClick={() => { setTag(null); resetPagination(); }}>
                Clear tag filter · {tag.name}
            </Button>}
            <DataTable columns={columns} data={rows} isLoading={assets.loading && !assets.previousData}
                isError={assets.error} noResultsText="No images found." SearchOption onSearchChange={changeSearch}
                pagination={pagination} hasNextPage={current?.pageInfo.hasNextPage}
                onPaginationChange={(next) => handlePaginationChange(next, current?.pageInfo)} />
            {target && <DeleteAlertModal isOpen itemId={target.id} name={target.originalFilename}
                loadingDelete={deleting} onClose={() => setTarget(null)} onConfirm={deleteAsset} />}
        </section>
    );
}
