"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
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
import CatalogPanel from "./CatalogPanel";

export function AttributeList() {
    const permission = PERMISSIONS.ATTRIBUTE;
    const { user, isLoading } = usePermissionGuard(permission.VIEW);
    const allowed = !isLoading && hasPermission(user, permission.VIEW);
    const [search, setSearch] = useState("");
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
    const editable = hasPermission(user, permission.EDIT);
    const deletable = hasPermission(user, permission.DELETE);
    const attributes = (result.data?.catalogAttributes ?? []).filter((attribute) => {
        const term = search.trim().toLowerCase();
        return [attribute.name, attribute.slug, ...attribute.values.map(({ label }) => label)]
            .some((value) => value.toLowerCase().includes(term));
    });
    const columns: ColumnDef<Attribute>[] = [
        { id: "name", header: "Attribute", cell: ({ row }) => <div className="py-1">
            {editable ? <Link className="font-semibold text-brand-blue-dark hover:underline" href={`/attributes/${row.original.id}`}>{row.original.name}</Link>
                : <span className="font-semibold">{row.original.name}</span>}
            <div className="text-xs text-slate-600">Slug: {row.original.slug}</div>
        </div> },
        { accessorKey: "sortOrder", header: "Sort order" },
        { id: "values", header: "Values", cell: ({ row }) => <div className="max-w-xl space-y-1 whitespace-normal">
            <div className="flex flex-wrap gap-1">
                {row.original.values.slice(0, 6).map((value) =>
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs" key={value.id}>{value.label}</span>)}
                {row.original.values.length > 6 && <span className="text-xs text-slate-600">+{row.original.values.length - 6} more</span>}
                {!row.original.values.length && <span className="text-xs text-slate-600">No values</span>}
            </div>
            {editable && <Link href={`/attributes/${row.original.id}#attribute-values`} className="inline-block text-xs font-medium text-brand-blue-dark hover:underline">
                Manage values
            </Link>}
        </div> },
        ...(editable || deletable ? [{ id: "actions", header: "Actions", cell: ({ row }: { row: { original: Attribute } }) =>
            <TableActions editHref={`/attributes/${row.original.id}`} showEdit={editable} showDelete={deletable}
                onDelete={() => setTarget(row.original)} disabled={loading} /> }] : []),
    ];
    return <section className="space-y-5">
        <AdminListHeader title="Attributes" description="Manage options used by product variants."
            addAction={hasPermission(user, permission.ADD) ? { label: "Add Attribute", href: "/attributes/add" } : undefined} />
        <DataTable data={attributes} SearchOption onSearchChange={setSearch} searchPlaceholder="Search attributes or values" columns={columns} isLoading={result.loading}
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
    const [values, setValues] = useState(() => (attribute?.values ?? []).map((value, index) => ({ ...value, rowKey: index })));
    const [valueToRemove, setValueToRemove] = useState<(typeof values)[number] | null>(null);
    const nextRowKey = useRef(values.length);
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
        <form onSubmit={submit} className="grid items-start gap-5 lg:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)]">
            <CatalogPanel title="Attribute details">
                <InputField label="Name" required value={name} onChange={(event) => setName(event.target.value)} />
                <InputField label="Slug" value={slug} placeholder="Generated from name if blank" onChange={(event) => setSlug(event.target.value)} />
                <InputField label="Sort Order" type="number" min={0} value={sortOrder} onChange={(event) => setSortOrder(Number(event.target.value))} />
                <FormActions name="Attribute" isEdit={Boolean(attribute)} isLoading={loading} cancelHref="/attributes" />
            </CatalogPanel>
            <CatalogPanel id="attribute-values" title={`Attribute values (${values.length})`} action={
                <Button type="button" variant="outline" size="sm" disabled={values.length >= 100} onClick={() => {
                    const rowKey = nextRowKey.current++;
                    setValues([...values, { rowKey, label: "", slug: "", sortOrder: values.length }]);
                }}><Plus aria-hidden="true" /> Add Value</Button>
            }>
                {values.length === 0 && <p className="rounded-lg border border-dashed p-5 text-sm text-slate-600">
                    Add the choices customers will select, such as Small, Medium, and Large.
                </p>}
                <ol className="divide-y divide-slate-100">
                    {values.map((value) => {
                        function update(next: Partial<AttributeValue>) {
                            setValues((previous) => previous.map((item) => item.rowKey === value.rowKey ? { ...item, ...next } : item));
                        }
                        return <li key={value.rowKey} className="grid items-end gap-3 py-3 first:pt-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6.5rem_auto]">
                            <InputField label="Label" required value={value.label} onChange={(event) => update({ label: event.target.value })} />
                            <InputField label="Slug" value={value.slug} onChange={(event) => update({ slug: event.target.value })} />
                            <InputField label="Sort Order" type="number" min={0} value={value.sortOrder}
                                onChange={(event) => update({ sortOrder: Number(event.target.value) })} />
                            <Button type="button" variant="destructive" size="icon" aria-label={`Remove ${value.label || "this value"}`}
                                onClick={() => setValueToRemove(value)}>
                                <Trash2 aria-hidden="true" />
                            </Button>
                        </li>;
                    })}
                </ol>
            </CatalogPanel>
        </form>
        {valueToRemove && <DeleteAlertModal isOpen name={valueToRemove.label || "attribute value"} action="Remove"
            description="This value will be removed when you save the attribute."
            onClose={() => setValueToRemove(null)}
            onConfirm={() => setValues((previous) => previous.filter((item) => item.rowKey !== valueToRemove.rowKey))} />}
    </section>;
}
