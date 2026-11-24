"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import FormActions from "@/components/CommonComps/FormActions";
import InputField from "@/components/CommonComps/InputField";
import SelectField from "@/components/CommonComps/SelectField";
import TextareaField from "@/components/CommonComps/TextareaField";
import AddEditPageSkeleton from "@/components/Skeletons/AddEditPageSkeleton";
import {
    CREATE_BRAND, CREATE_CATEGORY, GET_BRAND, GET_CATEGORIES, UPDATE_BRAND, UPDATE_CATEGORY,
    type Brand, type CatalogImage, type Category,
} from "@/graphql/catalog/catalogOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { getGraphQLError } from "@/utils/graphqlError";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import MediaPicker from "./MediaPicker";

type Props = { kind: "category" | "brand"; id?: number };

export default function CatalogEditor({ kind, id }: Props) {
    const category = kind === "category";
    const permission = category ? PERMISSIONS.CATEGORY : PERMISSIONS.BRAND;
    const required = id ? permission.EDIT : permission.ADD;
    const { user, isLoading } = usePermissionGuard(required);
    const allowed = !isLoading && hasPermission(user, required);
    const categories = useQuery<{ catalogCategories: Category[] }>(GET_CATEGORIES, {
        skip: !allowed || !category, fetchPolicy: "no-cache",
    });
    const brand = useQuery<{ catalogBrand: Brand | null }>(GET_BRAND, {
        skip: !allowed || category || !id, variables: { id }, fetchPolicy: "no-cache",
    });
    if (isLoading || categories.loading || brand.loading) return <AddEditPageSkeleton />;
    if (!allowed) return null;
    const error = categories.error || brand.error;
    if (error) return <p role="alert" className="text-red-700">{getGraphQLError(error)}</p>;
    const tree = categories.data?.catalogCategories ?? [];
    const record = category ? tree.find((entry) => entry.id === id) : brand.data?.catalogBrand;
    if (id && !record) return <p role="status">This {kind} could not be found.</p>;

    return <CatalogForm key={id ?? "new"} kind={kind} id={id} record={record} tree={tree}
        canBrowse={hasPermission(user, PERMISSIONS.MEDIA.VIEW)} canUpload={hasPermission(user, PERMISSIONS.MEDIA.ADD)} />;
}

function CatalogForm({ kind, id, record, tree, canBrowse, canUpload }: Props & {
    record?: Category | Brand | null;
    tree: Category[];
    canBrowse: boolean;
    canUpload: boolean;
}) {
    const category = kind === "category";
    const initialCategory = record && "image" in record ? record : null;
    const initialBrand = record && "logo" in record ? record : null;
    const singular = category ? "Category" : "Brand";
    const listing = category ? "Categories" : "Brands";
    const base = category ? "/categories" : "/brands";
    const heading = `${id ? "Edit" : "Add"} ${singular}`;
    const router = useRouter();
    const [save, { loading }] = useMutation(category
        ? (id ? UPDATE_CATEGORY : CREATE_CATEGORY)
        : (id ? UPDATE_BRAND : CREATE_BRAND));
    const [name, setName] = useState(record?.name ?? "");
    const [slug, setSlug] = useState(record?.slug ?? "");
    const [description, setDescription] = useState(record?.description ?? "");
    const [seoTitle, setSeoTitle] = useState(record?.seoTitle ?? "");
    const [metaDescription, setMetaDescription] = useState(record?.metaDescription ?? "");
    const [active, setActive] = useState(record?.isActive ?? false);
    const [image, setImage] = useState<CatalogImage | null>(initialCategory?.image ?? initialBrand?.logo ?? null);
    const [parentId, setParentId] = useState(initialCategory?.parentId ?? null);
    const [sortOrder, setSortOrder] = useState(String(initialCategory?.sortOrder ?? 0));

    const excluded = new Set<number>(id ? [id] : []);
    const parents = tree.filter((item) => {
        if (item.parentId !== null && excluded.has(item.parentId)) excluded.add(item.id);
        return !excluded.has(item.id);
    }).map((item) => ({ value: item.id, label: `${"— ".repeat(Math.min(item.depth, 12))}${item.name}` }));

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        const order = Number(sortOrder);
        if (!name.trim() || (category && (!Number.isInteger(order) || order < 0 || order > 2147483647))) {
            toast.error(!name.trim() ? "Enter a name." : "Enter a valid non-negative sort order.");
            return;
        }
        try {
            const input = {
                name, slug, description, isActive: active, seoTitle, metaDescription,
                ...(category ? { parentId, sortOrder: order, imageMediaId: image?.id ?? null }
                    : { logoMediaId: image?.id ?? null }),
            };
            await save({ variables: { ...(id ? { id } : {}), input } });
            toast.success(`${singular} ${id ? "updated" : "created"}.`);
            router.push(base);
        } catch (error) {
            toast.error(getGraphQLError(error));
        }
    }

    return (
        <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
                <Breadcrumb items={[{ label: listing, href: base }, { label: heading }]} />
            </div>
            <form onSubmit={submit} className="space-y-5 rounded-lg border bg-white p-5 shadow-sm">
                <div className="grid gap-5 sm:grid-cols-2">
                    <InputField label={`${singular} Name`} value={name} required onChange={(event) => setName(event.target.value)} />
                    <InputField label="Slug" value={slug} placeholder="Generated from name if blank" onChange={(event) => setSlug(event.target.value)} />
                    {category && <>
                        <SelectField label="Parent Category" value={parentId} options={parents} placeholder="Root category"
                            onChange={(value) => setParentId(typeof value === "number" ? value : null)} />
                        <InputField label="Sort Order" type="number" min={0} value={sortOrder}
                            onChange={(event) => setSortOrder(event.target.value)} />
                    </>}
                    <SelectField label="Status" value={active ? "active" : "inactive"} isClearable={false}
                        options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]}
                        onChange={(value) => setActive(value === "active")} />
                    <MediaPicker label={category ? "Category Image" : "Brand Logo"} value={image}
                        canBrowse={canBrowse} canUpload={canUpload} onChange={setImage} />
                </div>
                <TextareaField label="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
                <InputField label="SEO Title" value={seoTitle} onChange={(event) => setSeoTitle(event.target.value)} />
                <TextareaField label="Meta Description" value={metaDescription}
                    onChange={(event) => setMetaDescription(event.target.value)} />
                <FormActions name={singular} isEdit={Boolean(id)} isLoading={loading} cancelHref={base} />
            </form>
        </section>
    );
}
