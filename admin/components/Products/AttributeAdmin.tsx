"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import AdminListHeader from "@/components/CommonComps/AdminListHeader";
import DataTable from "@/components/CommonComps/DataTable";
import TableActions from "@/components/CommonComps/TableActions";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import InputField from "@/components/CommonComps/InputField";
import FormActions from "@/components/CommonComps/FormActions";
import { Button } from "@/components/ui/button";
import { GET_ATTRIBUTES, CREATE_ATTRIBUTE, UPDATE_ATTRIBUTE, DELETE_ATTRIBUTE, type Attribute, type AttributeValue } from "@/graphql/products/productOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import { getGraphQLError } from "@/utils/graphqlError";

export function AttributeList() {
    const permission = PERMISSIONS.ATTRIBUTE;
    const { user, isLoading } = usePermissionGuard(permission.VIEW);
    const allowed = !isLoading && hasPermission(user, permission.VIEW);
    const [target, setTarget] = useState<Attribute | null>(null);
    const result = useQuery<{ catalogAttributes: Attribute[] }>(GET_ATTRIBUTES, { skip: !allowed, fetchPolicy: "no-cache" });
    const [remove, { loading }] = useMutation(DELETE_ATTRIBUTE);
    if (!allowed) return null;
    async function deleteEntry(id: number) {
        try {
            await remove({ variables: { id } });
            toast.success("Attribute deleted.");
            await result.refetch();
        } catch (error) { toast.error(getGraphQLError(error)); }
    }
    const columns: ColumnDef<Attribute>[] = [
        { accessorKey: "name", header: "Name" }, { accessorKey: "slug", header: "Slug" },
        { id: "values", header: "Values", cell: ({ row }) => row.original.values.map((item) => item.label).join(", ") },
        { id: "actions", header: "Actions", cell: ({ row }) => <TableActions editHref={`/attributes/${row.original.id}`}
            showEdit={hasPermission(user, permission.EDIT)} showDelete={hasPermission(user, permission.DELETE)}
            onDelete={() => setTarget(row.original)} disabled={loading} /> },
    ];
    return <section className="space-y-5">
        <AdminListHeader title="Attributes" description="Manage options used by product variants."
            addAction={hasPermission(user, permission.ADD) ? { label: "Add Attribute", href: "/attributes/add" } : undefined} />
        <DataTable data={result.data?.catalogAttributes ?? []} columns={columns} isLoading={result.loading}
            isError={result.error} hidePerPageCount hidePagination noResultsText="No attributes found." />
        {target && <DeleteAlertModal isOpen itemId={target.id} name={target.name} loadingDelete={loading}
            onClose={() => setTarget(null)} onConfirm={deleteEntry} />}
    </section>;
}

export function AttributeEditor({ id }: { id?: number }) {
    const permission = id ? PERMISSIONS.ATTRIBUTE.EDIT : PERMISSIONS.ATTRIBUTE.ADD;
    const { user, isLoading } = usePermissionGuard(permission);
    const allowed = !isLoading && hasPermission(user, permission);
    const result = useQuery<{ catalogAttributes: Attribute[] }>(GET_ATTRIBUTES, { skip: !allowed || !id, fetchPolicy: "no-cache" });
    if (!allowed || result.loading) return null;
    if (result.error) return <p role="alert">{getGraphQLError(result.error)}</p>;
    const attribute = result.data?.catalogAttributes.find((item) => item.id === id);
    if (id && !attribute) return <p>This attribute could not be found.</p>;
    return <AttributeForm attribute={attribute} />;
}

function AttributeForm({ attribute }: { attribute?: Attribute }) {
    const router = useRouter();
    const [save, { loading }] = useMutation(attribute ? UPDATE_ATTRIBUTE : CREATE_ATTRIBUTE);
    const [name, setName] = useState(attribute?.name ?? "");
    const [slug, setSlug] = useState(attribute?.slug ?? "");
    const [sortOrder, setSortOrder] = useState(attribute?.sortOrder ?? 0);
    const [values, setValues] = useState<AttributeValue[]>(attribute?.values ?? []);
    const heading = attribute ? "Edit Attribute" : "Add Attribute";

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        try {
            await save({ variables: { ...(attribute ? { id: attribute.id } : {}), input: {
                name, slug, sortOrder, values: values.map(({ id, label, slug, sortOrder }) => ({ id, label, slug, sortOrder })),
            } } });
            toast.success(attribute ? "Attribute updated." : "Attribute created.");
            router.push("/attributes");
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    return <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold">{heading}</h1>
            <Breadcrumb items={[{ label: "Attributes", href: "/attributes" }, { label: heading }]} />
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-lg border bg-white p-5">
            <InputField label="Name" required value={name} onChange={(event) => setName(event.target.value)} />
            <InputField label="Slug" value={slug} onChange={(event) => setSlug(event.target.value)} />
            <InputField label="Sort Order" type="number" min={0} value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value))} />
            <h2 className="font-semibold">Values</h2>
            {values.map((value, index) => {
                function update(next: Partial<AttributeValue>) {
                    setValues(values.map((item, position) => position === index ? { ...item, ...next } : item));
                }
                return <div className="grid items-end gap-3 sm:grid-cols-4" key={value.id ?? `new-${index}`}>
                    <InputField label="Label" required value={value.label} onChange={(event) => update({ label: event.target.value })} />
                    <InputField label="Slug" value={value.slug} onChange={(event) => update({ slug: event.target.value })} />
                    <InputField label="Sort Order" type="number" min={0} value={value.sortOrder}
                        onChange={(event) => update({ sortOrder: Number(event.target.value) })} />
                    <Button type="button" variant="outline" onClick={() => setValues(values.filter((_, i) => i !== index))}>Remove</Button>
                </div>;
            })}
            <Button type="button" variant="outline" disabled={values.length >= 100}
                onClick={() => setValues([...values, { label: "", slug: "", sortOrder: values.length }])}>Add Value</Button>
            <FormActions name="Attribute" isEdit={Boolean(attribute)} isLoading={loading} cancelHref="/attributes" />
        </form>
    </section>;
}
