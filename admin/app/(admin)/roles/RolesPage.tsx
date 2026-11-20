"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import DataTable, { type SortingState } from "@/components/CommonComps/DataTable";
import { GET_ROLES } from "@/graphql/roles/rolesQueries";
import { DELETE_ROLE } from "@/graphql/roles/rolesMutations";
import { useCancelableQuery } from "@/hooks/useCancelableQuery";
import { useCancelableMutation } from "@/hooks/useCancelableMutation";
import { toast } from "sonner";
import { toastStyles } from "@/utils/toastStyles";
import { ColumnDef } from "@tanstack/react-table";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import TableActions from "@/components/CommonComps/TableActions";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { useCursorPagination } from "@/hooks/useCursorPagination";
import Link from "next/link";
import { getGraphQLError } from "@/utils/graphqlError";

interface Permission {
    id?: number;
    name?: string;
}

interface Role {
    id?: number;
    name?: string;
    slug?: string | null;
    description?: string | null;
    permissions?: Permission[];
}

interface GetRolesQuery {
    getRoles: {
        data: Role[];
        pageInfo: {
            hasNextPage: boolean;
            endCursor: number | null;
        };
    };
}

export default function RolesPage() {

    const { user } = usePermissionGuard(PERMISSIONS.ROLE.VIEW);

    const [search, setSearch] = useState("");
    const [sorting, setSorting] = useState<SortingState>({
        orderBy: "name",
        orderDirection: "asc",
    });
    const [deleteId, setDeleteId] = useState<number | null>(null);

    const {
        pagination,
        cursors,
        resetPagination,
        handlePaginationChange,
    } = useCursorPagination();

    const { data, loading, error, refetch } = useCancelableQuery<GetRolesQuery>(GET_ROLES, {
        variables: {
            first: pagination.pageSize,
            after: cursors[pagination.pageIndex] ?? null,
            search,
            sortBy: sorting.orderBy,
            sortOrder: sorting.orderDirection,
        },
        fetchPolicy: "cache-and-network",
    });

    const roles: Role[] = data?.getRoles?.data ?? [];
    const pageInfo = data?.getRoles?.pageInfo;

    const [deleteRole, { loading: loadingDelete }] =
        useCancelableMutation(DELETE_ROLE, {
            onCompleted: () => {
                toast.success("Role deleted successfully", toastStyles.success);
                setDeleteId(null);
                refetch();
            },
            onError: (error) => {
                toast.error(getGraphQLError(error), toastStyles.error);
            },
        });

    const columns = useMemo<ColumnDef<Role>[]>(
        () => [
            {
                id: "#",
                header: "#",
                enableSorting: false,
                cell: ({ row }) =>
                    row.index +
                    1 +
                    pagination.pageIndex * pagination.pageSize,
            },
            {
                accessorKey: "name",
                header: "Role Name",
                enableSorting: true,
            },
            {
                accessorKey: "description",
                header: "Description",
                enableSorting: false,
                cell: ({ row }) =>
                    row.original.description || "-",
            },
            {
                id: "actions",
                header: "Actions",
                enableSorting: false,
                cell: ({ row }) => {
                    const id = row.original.id;

                    return (
                        <TableActions
                            editHref={`/roles/${id}`}
                            onDelete={() => {
                                if (id !== undefined) {
                                    setDeleteId(id);
                                }
                            }}
                            showEdit={hasPermission(user, PERMISSIONS.ROLE.EDIT)}
                            showDelete={hasPermission(user, PERMISSIONS.ROLE.DELETE)}
                        />
                    );
                },
            },
        ],
        [pagination, user]
    );

    return (
        <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Roles
                    </h1>

                    <p className="mt-1 text-sm text-brand-text-subtle">
                        Manage roles and permissions for your administration.
                    </p>
                </div>

                {hasPermission(user, PERMISSIONS.ROLE.ADD) && (
                    <Link href="/roles/add">
                        <Button className=" h-10 rounded-lg bg-brand-blue px-4 text-smfont-medium text-white shadow-sm transition-all hover:bg-brand-blue-dark hover:shadow-md focus-visible:ring-2 focus-visible:ring-brand-blue/30">
                            <Plus className="mr-1.5 h-4 w-4" />
                            Add Role
                        </Button>
                    </Link>
                )}
            </div>

            <div className="overflow-hidden rounded-xl bg-[#e6ebf5] shadow-sm">
                <DataTable
                    data={roles}    
                    columns={columns}
                    isLoading={loading}
                    isError={error}
                    pagination={pagination}
                    onPaginationChange={(nextPagination) =>
                        handlePaginationChange(nextPagination, pageInfo)
                    }
                    hasNextPage={pageInfo?.hasNextPage ?? false}
                    noResultsText="No roles found."
                    sorting={sorting}
                    onSortingChange={(updater) => {
                        setSorting((prev) => updater(prev));
                        resetPagination();
                    }}
                    SearchOption
                    onSearchChange={(value) => {
                        setSearch(value);
                        resetPagination();
                    }}
                />
            </div>

            <DeleteAlertModal
                isOpen={deleteId !== null}
                itemId={deleteId!}
                onClose={() => setDeleteId(null)}
                onConfirm={(id) =>
                    deleteRole({
                        variables: {
                            id: Number(id),
                        },
                    })
                }
                loadingDelete={loadingDelete}
                name="Role"
            />
        </section>
    );
}