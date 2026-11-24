"use client";

import type { DocumentNode } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import FormActions from "@/components/CommonComps/FormActions";
import TableActions from "@/components/CommonComps/TableActions";
import { getGraphQLError } from "@/utils/graphqlError";

export default function PricingRuleList<T extends { id?: number }>({ title, description, name, query, queryKey, mutation,
    empty, columns, canEdit, match, fields, toInput }: {
    title: string; description: string; name: string; query: DocumentNode; queryKey: string; mutation: DocumentNode;
    empty: T; columns: ColumnDef<T>[]; canEdit: boolean; match: (row: T, search: string) => boolean;
    fields: (draft: T, update: (patch: Partial<T>) => void) => ReactNode; toInput: (draft: T) => object;
}) {
    const result = useQuery<Record<string, T[]>>(query, { fetchPolicy: "no-cache" });
    const [save, { loading }] = useMutation(mutation);
    const [draft, setDraft] = useState<T | null>(null);
    const [search, setSearch] = useState("");
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
    const changeSearch = useCallback((value: string) => {
        setSearch(value.trim().toLowerCase());
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    }, []);
    const matches = (result.data?.[queryKey] ?? []).filter((row) => !search || match(row, search));
    const pageIndex = Math.min(pagination.pageIndex, Math.max(0, Math.ceil(matches.length / pagination.pageSize) - 1));
    const offset = pageIndex * pagination.pageSize;

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (!draft || loading || !canEdit) return;
        try {
            await save({ variables: { input: toInput(draft) } });
            setDraft(null);
            toast.success(`${name} saved.`);
            void result.refetch().catch((error) => toast.error(getGraphQLError(error)));
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    return <section className="space-y-4">
        <AdminListHeader title={title} description={description}
            addAction={canEdit ? { label: `Add ${name}`, onClick: () => setDraft(empty), disabled: loading } : undefined} />
        {draft && canEdit && <form onSubmit={submit} className="space-y-4 rounded-lg border bg-background p-5 shadow-sm">
            <h2 className="font-semibold">{draft.id ? "Edit" : "Add"} {name}</h2>
            <fieldset disabled={loading} className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
                {fields(draft, (patch) => setDraft({ ...draft, ...patch }))}
            </fieldset>
            <FormActions name={name} isEdit={Boolean(draft.id)} isLoading={loading} onCancel={() => setDraft(null)} />
        </form>}
        <DataTable columns={canEdit ? [...columns, { id: "actions", header: "Actions",
            cell: ({ row }) => <TableActions showDelete={false} disabled={loading} onEdit={() => setDraft(row.original)} /> }] : columns}
            data={matches.slice(offset, offset + pagination.pageSize)} isLoading={result.loading} isError={result.error}
            SearchOption onSearchChange={changeSearch} noResultsText="No matching records found."
            pagination={{ ...pagination, pageIndex }} hasNextPage={offset + pagination.pageSize < matches.length}
            onPaginationChange={(next) => setPagination({ ...next, pageIndex: next.pageSize === pagination.pageSize ? next.pageIndex : 0 })} />
    </section>;
}
