"use client";

import type { DocumentNode } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import { getGraphQLError } from "@/utils/graphqlError";

type Props<T extends { id?: number }> = {
    id?: number; name: string; parentLabel: string; parentHref: string; query: DocumentNode; queryKey: string;
    mutation: DocumentNode; empty: T; fields: (draft: T, update: (patch: Partial<T>) => void) => ReactNode;
    toInput: (draft: T) => object;
};

export default function AdminRecordEditor<T extends { id?: number }>(props: Props<T>) {
    const { id, query, queryKey, empty } = props;
    const result = useQuery<Record<string, T[]>>(query, { skip: id === undefined, fetchPolicy: "no-cache" });
    if (result.loading) return <AddEditPageSkeleton />;
    if (result.error) return <p role="alert" className="text-destructive">{getGraphQLError(result.error)}</p>;
    const record = id === undefined ? empty : result.data?.[queryKey]?.find((item) => item.id === id);
    if (!record) return <p role="status">This record could not be found.</p>;
    return <RuleForm key={id ?? "new"} {...props} initial={record} />;
}

function RuleForm<T extends { id?: number }>({ id, name, parentLabel, parentHref, mutation, fields, toInput, initial }:
    Props<T> & { initial: T }) {
    const router = useRouter();
    const [draft, setDraft] = useState(initial);
    const [save, { loading }] = useMutation(mutation);
    const title = `${id ? "Edit" : "Add"} ${name}`;

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        try {
            await save({ variables: { input: toInput(draft) } });
            toast.success(`${name} saved.`);
            router.push(parentHref);
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    return <section className="space-y-4">
        <AdminListHeader title={title} description=""
            breadcrumb={<Breadcrumb items={[{ label: parentLabel, href: parentHref }, { label: title }]} />} />
        <form onSubmit={submit} className="space-y-4 rounded-lg border bg-background p-5 shadow-sm">
            <fieldset disabled={loading} className="grid min-w-0 items-start gap-4 sm:grid-cols-2">
                {fields(draft, (patch) => setDraft((current) => ({ ...current, ...patch })))}
            </fieldset>
            <FormActions name={name} isEdit={Boolean(id)} isLoading={loading} cancelHref={parentHref} />
        </form>
    </section>;
}
