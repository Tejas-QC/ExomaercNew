"use client";

import type { DocumentNode } from "@apollo/client";
import { useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState, type ReactNode } from "react";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import TableActions from "@/components/CommonComps/TableActions";

export default function PricingRuleList<T extends { id?: number }>({ title, description, name, query, queryKey,
    columns, canEdit, canEditRow, match, base, intro }: {
    title: string; description: string; name: string; query: DocumentNode; queryKey: string;
    columns: ColumnDef<T>[]; canEdit: boolean; canEditRow?: (row: T) => boolean; match: (row: T, search: string) => boolean; base: string; intro?: ReactNode;
}) {
    const result = useQuery<Record<string, T[]>>(query, { fetchPolicy: "no-cache" });
    const [search, setSearch] = useState("");
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
    const changeSearch = useCallback((value: string) => {
        setSearch(value.trim().toLowerCase());
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    }, []);
    const matches = (result.data?.[queryKey] ?? []).filter((row) => !search || match(row, search));
    const pageIndex = Math.min(pagination.pageIndex, Math.max(0, Math.ceil(matches.length / pagination.pageSize) - 1));
    const offset = pageIndex * pagination.pageSize;

    return <section className="space-y-4">
        <AdminListHeader title={title} description={description}
            addAction={canEdit ? { label: `Add ${name}`, href: `${base}/add` } : undefined} />
        {intro}
        <DataTable columns={canEdit ? [...columns, { id: "actions", header: "Actions",
            cell: ({ row }) => (!canEditRow || canEditRow(row.original)) && <TableActions showDelete={false} editHref={`${base}/${row.original.id}`} /> }] : columns}
            data={matches.slice(offset, offset + pagination.pageSize)} isLoading={result.loading} isError={result.error}
            SearchOption onSearchChange={changeSearch} noResultsText={search ? "No matching records found." : `No ${title.toLowerCase()} found.`}
            pagination={{ ...pagination, pageIndex }} hasNextPage={offset + pagination.pageSize < matches.length}
            onPaginationChange={(next) => setPagination({ ...next, pageIndex: next.pageSize === pagination.pageSize ? next.pageIndex : 0 })} />
    </section>;
}
