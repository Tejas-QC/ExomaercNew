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
import { Button } from "@/components/ui/button";
import { CREATE_PRODUCT, UPDATE_PRODUCT, GET_PRODUCT, GET_PRODUCT_CHOICES, type ProductChoices, type Product, type Variant } from "@/graphql/products/productOperations";
import { usePermissionGuard } from "@/hooks/usePermissionGuard";
import { hasPermission, PERMISSIONS } from "@/utils/hasPermission";
import { getGraphQLError } from "@/utils/graphqlError";
import ProductGallery from "./ProductGallery";

const emptyVariant = (optionValueIds: number[] = []): Variant => ({
    sku: "", barcode: null, price: "", cost: null, weightG: null, lengthMm: null, widthMm: null, heightMm: null,
    isActive: true, optionValueIds, images: [],
});
const emptyProduct: Omit<Product, "id"> = {
    name: "", slug: "", type: "SIMPLE", status: "DRAFT", brandId: null, taxClassId: null, shortDescription: "",
    description: "", seoTitle: "", metaDescription: "", categoryIds: [], attributeValueIds: [], images: [], variants: [emptyVariant()],
};
export const statuses = [{ value: "DRAFT", label: "Draft" }, { value: "PUBLISHED", label: "Published" }, { value: "ARCHIVED", label: "Archived" }];
const measures = [["weightG", "Weight (g)"], ["lengthMm", "Length (mm)"], ["widthMm", "Width (mm)"], ["heightMm", "Height (mm)"]] as const;
const selectionId = (value: unknown) => typeof value === "number" ? value : null;

export default function ProductEditor({ id }: { id?: number }) {
    const required = id ? PERMISSIONS.PRODUCT.EDIT : PERMISSIONS.PRODUCT.ADD;
    const { user, isLoading } = usePermissionGuard(required);
    const allowed = !isLoading && hasPermission(user, required);
    const choices = useQuery<ProductChoices>(GET_PRODUCT_CHOICES, { skip: !allowed, fetchPolicy: "no-cache" });
    const result = useQuery<{ catalogProduct: Product | null }>(GET_PRODUCT, { skip: !allowed || !id, variables: { id }, fetchPolicy: "no-cache" });
    if (isLoading || choices.loading || result.loading) return <AddEditPageSkeleton />;
    if (!allowed) return null;
    if (choices.error || result.error) return <p role="alert">{getGraphQLError(choices.error || result.error)}</p>;
    if (id && !result.data?.catalogProduct) return <p>This product could not be found.</p>;
    if (!choices.data) return null;
    return <ProductForm key={id ?? "new"} product={result.data?.catalogProduct} choices={choices.data}
        canBrowse={hasPermission(user, PERMISSIONS.MEDIA.VIEW)} />;
}

function ProductForm({ product, choices, canBrowse }: { product?: Product | null; choices: ProductChoices; canBrowse: boolean }) {
    const router = useRouter();
    const [form, setForm] = useState<Omit<Product, "id">>(product ?? emptyProduct);
    const [save, { loading }] = useMutation(product ? UPDATE_PRODUCT : CREATE_PRODUCT);
    function change<T extends keyof Omit<Product, "id">>(key: T, value: Product[T]) {
        setForm((previous) => ({ ...previous, [key]: value }));
    }
    function changeVariant(index: number, fields: Partial<Variant>) {
        setForm((previous) => ({ ...previous, variants: previous.variants.map((variant, i) => i === index ? { ...variant, ...fields } : variant) }));
    }
    const previousValues = form.attributeValueIds;
    const groups = choices.catalogAttributes.map((attribute) => attribute.values.flatMap(({ id }) =>
        id !== undefined && previousValues.includes(id) ? [id] : [])).filter((group) => group.length > 0);
    const labelById = new Map(choices.catalogAttributes.flatMap((attribute) =>
        attribute.values.map((value) => [value.id, `${attribute.name}: ${value.label}`] as const)));
    const key = (values: number[]) => [...values].sort((a, b) => a - b).join(":");

    function generate() {
        const total = groups.reduce((n, group) => n * group.length, 1);
        if (!groups.length || total > 200) {
            toast.error(groups.length ? "Reduce the selection to 200 combinations or fewer." : "Choose attribute values first.");
            return;
        }
        const selected = new Map(form.variants.map((variant) => [key(variant.optionValueIds), variant]));
        const combinations = groups.reduce<number[][]>((rows, group) =>
            rows.flatMap((row) => group.map((value) => [...row, value])), [[]]);
        change("variants", combinations.map((values) => selected.get(key(values)) ?? emptyVariant(values)));
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        const { images, variants, ...fields } = form;
        // Existing records include an ID that belongs in the mutation argument.
        const { id: _id, __typename: _type, ...productFields } = fields as typeof fields & { id?: number; __typename?: string };
        void _id;
        void _type;
        try {
            await save({ variables: { ...(product ? { id: product.id } : {}), input: {
                ...productFields, mediaIds: images.map(({ id }) => id),
                variants: variants.map(({ id, sku, barcode, price, cost, weightG, lengthMm, widthMm, heightMm, isActive, optionValueIds, images }) =>
                    ({ id, sku, barcode, price, cost, weightG, lengthMm, widthMm, heightMm, isActive, optionValueIds,
                        mediaIds: images.map((image) => image.id) })),
            } } });
            toast.success(product ? "Product updated." : "Product created.");
            router.push("/products");
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    const heading = product ? "Edit Product" : "Add Product";
    return <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold">{heading}</h1>
            <Breadcrumb items={[{ label: "Products", href: "/products" }, { label: heading }]} />
        </div>
        <form onSubmit={submit} className="space-y-6 rounded-lg border bg-white p-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <InputField label="Name" required value={form.name} onChange={(event) => change("name", event.target.value)} />
                <InputField label="Slug" value={form.slug} placeholder="Generated from name if blank" onChange={(event) => change("slug", event.target.value)} />
                <SelectField label="Product Type" value={form.type} isClearable={false} disabled={Boolean(product)}
                    options={[{ value: "SIMPLE", label: "Simple" }, { value: "VARIABLE", label: "Variable" }]}
                    onChange={(value) => setForm({ ...form, type: value === "VARIABLE" ? "VARIABLE" : "SIMPLE",
                        attributeValueIds: [], variants: value === "VARIABLE" ? [] : [emptyVariant()] })} />
                <SelectField label="Status" value={form.status} isClearable={false} options={statuses}
                    onChange={(value) => change("status", value as Product["status"])} />
                <SelectField label="Brand" value={form.brandId} options={choices.catalogProductBrands}
                    onChange={(value) => change("brandId", selectionId(value))} />
                <SelectField label="Categories" value={form.categoryIds} isMulti options={choices.catalogProductCategories.map((row) =>
                    ({ value: row.id, label: `${"— ".repeat(Math.min(row.depth, 12))}${row.name}` }))}
                    onChange={(value) => change("categoryIds", Array.isArray(value) ? value.map(Number) : [])} />
                <SelectField label="Tax Class" value={form.taxClassId} options={choices.taxClasses}
                    onChange={(value) => change("taxClassId", selectionId(value))} />
                <InputField label="SEO Title" value={form.seoTitle ?? ""} onChange={(event) => change("seoTitle", event.target.value)} />
            </div>
            <TextareaField label="Short Description" value={form.shortDescription ?? ""} onChange={(event) => change("shortDescription", event.target.value)} />
            <TextareaField label="Description" value={form.description ?? ""} onChange={(event) => change("description", event.target.value)} />
            <TextareaField label="Meta Description" value={form.metaDescription ?? ""} onChange={(event) => change("metaDescription", event.target.value)} />
            <fieldset className="space-y-3 border-t pt-4">
                <legend className="px-1 font-semibold">Product Gallery</legend>
                <ProductGallery images={form.images} onChange={(images) => change("images", images)} canBrowse={canBrowse} />
            </fieldset>
            {form.type === "VARIABLE" && <fieldset className="space-y-3 border-t pt-4">
                <legend className="px-1 font-semibold">Variant Options</legend>
                <SelectField label="Attribute Values" isMulti value={form.attributeValueIds}
                    options={[...labelById].flatMap(([id, label]) => id === undefined ? [] : [{ value: id, label }])}
                    onChange={(value) => change("attributeValueIds", Array.isArray(value) ? value.map(Number) : [])} />
                <Button type="button" variant="outline" onClick={generate}>Generate Variants</Button>
            </fieldset>}
            {form.variants.map((variant, index) => <fieldset key={key(variant.optionValueIds) || "simple"} className="space-y-3 rounded border p-4">
                <legend className="px-1 font-semibold">{variant.optionValueIds.map((id) => labelById.get(id)).join(" · ") || "Pricing and Shipping"}</legend>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <InputField label="SKU" required value={variant.sku} onChange={(event) => changeVariant(index, { sku: event.target.value })} />
                    <InputField label="Barcode" value={variant.barcode ?? ""} onChange={(event) => changeVariant(index, { barcode: event.target.value })} />
                    <InputField label="Price" required value={variant.price} onChange={(event) => changeVariant(index, { price: event.target.value })} />
                    <InputField label="Cost" value={variant.cost ?? ""} onChange={(event) => changeVariant(index, { cost: event.target.value })} />
                    {measures.map(([field, label]) => <InputField key={field} type="number" min={0} label={label} value={variant[field] ?? ""}
                        onChange={(event) => changeVariant(index, { [field]: event.target.value ? Number(event.target.value) : null })} />)}
                </div>
                <label className="flex items-center gap-2"><input type="checkbox" checked={variant.isActive}
                    onChange={(event) => changeVariant(index, { isActive: event.target.checked })} /> Active</label>
                <ProductGallery images={variant.images} onChange={(images) => changeVariant(index, { images })} canBrowse={canBrowse} />
                {form.type === "VARIABLE" && <Button type="button" variant="outline"
                    onClick={() => change("variants", form.variants.filter((_, i) => index !== i))}>Remove Variant</Button>}
            </fieldset>)}
            <FormActions name="Product" isEdit={Boolean(product)} isLoading={loading} cancelHref="/products" />
        </form>
    </section>;
}
