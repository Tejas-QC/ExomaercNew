"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { ChevronDown, Fingerprint, Layers3, Settings2, Truck } from "lucide-react";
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
import CatalogPanel from "./CatalogPanel";
import { statuses } from "./productLabels";

const emptyVariant = (optionValueIds: number[] = []): Variant => ({
    sku: "", barcode: null, price: "", cost: null, weightG: null, lengthMm: null, widthMm: null, heightMm: null,
    isActive: true, optionValueIds, images: [],
});
const emptyProduct: Omit<Product, "id"> = {
    name: "", slug: "", type: "SIMPLE", status: "DRAFT", brandId: null, taxClassId: null, shortDescription: "",
    description: "", seoTitle: "", metaDescription: "", categoryIds: [], attributeValueIds: [], images: [], variants: [emptyVariant()],
};
const measures = [["weightG", "Weight (g)"], ["lengthMm", "Length (mm)"], ["widthMm", "Width (mm)"], ["heightMm", "Height (mm)"]] as const;
const productSections = [
    { id: "general", label: "General", icon: Settings2 },
    { id: "identifiers", label: "Identifiers", icon: Fingerprint },
    { id: "shipping", label: "Shipping", icon: Truck },
    { id: "attributes", label: "Attributes", icon: Layers3 },
    { id: "variations", label: "Variations", icon: Layers3 },
] as const;
type ProductSection = (typeof productSections)[number]["id"];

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
    const [activeSection, setActiveSection] = useState<ProductSection>("general");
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
        setActiveSection("variations");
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
    const simple = form.type === "SIMPLE";
    const simpleVariant = simple ? form.variants[0] : undefined;
    const sections = productSections.filter(({ id }) =>
        simple ? id !== "attributes" && id !== "variations" : id !== "identifiers" && id !== "shipping");
    const currentSection = sections.some(({ id }) => id === activeSection) ? activeSection : "general";
    const submitLabel = form.status === "DRAFT" ? "Save Draft"
        : form.status === "PUBLISHED" && product?.status !== "PUBLISHED" ? "Publish"
        : form.status === "ARCHIVED" && product && product.status !== "ARCHIVED" ? "Archive Product"
        : undefined;

    return <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
            <Breadcrumb items={[{ label: "Products", href: "/products" }, { label: heading }]} />
        </div>
        <form onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="min-w-0 space-y-5">
                <CatalogPanel title="Product details">
                    <InputField label="Product Name" required value={form.name} onChange={(event) => change("name", event.target.value)} />
                    <InputField label="Slug" value={form.slug} placeholder="Generated from name if blank" onChange={(event) => change("slug", event.target.value)} />
                    <TextareaField label="Description" value={form.description ?? ""} onChange={(event) => change("description", event.target.value)} />
                    <TextareaField label="Short Description" value={form.shortDescription ?? ""} onChange={(event) => change("shortDescription", event.target.value)} />
                </CatalogPanel>

                <CatalogPanel title="Product data">
                    <div className="max-w-72">
                        <SelectField label="Product Type" value={form.type} isClearable={false} disabled={Boolean(product)}
                            options={[{ value: "SIMPLE", label: "Simple product" }, { value: "VARIABLE", label: "Variable product" }]}
                            onChange={(value) => {
                                setForm((previous) => ({ ...previous, type: value === "VARIABLE" ? "VARIABLE" : "SIMPLE",
                                    attributeValueIds: [], variants: value === "VARIABLE" ? [] : [emptyVariant()] }));
                                setActiveSection("general");
                            }} />
                    </div>
                    <nav aria-label="Product data sections" className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                        {sections.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={id === currentSection}
                            onClick={() => setActiveSection(id)}
                            className="flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-brand-blue aria-pressed:bg-white aria-pressed:text-brand-blue-dark aria-pressed:shadow-sm">
                            <Icon className="size-4" aria-hidden="true" />{label}
                        </button>)}
                    </nav>
                    {currentSection === "general" && <div className="grid gap-4 sm:grid-cols-2">
                        <SelectField label="Tax Class" value={form.taxClassId} options={choices.taxClasses}
                            onChange={(value) => change("taxClassId", selectionId(value))} />
                        {simpleVariant && <VariantFields variant={simpleVariant} section="pricing" onChange={(fields) => changeVariant(0, fields)} />}
                    </div>}
                    {currentSection === "identifiers" && simpleVariant &&
                        <div className="grid gap-4 sm:grid-cols-2"><VariantFields variant={simpleVariant} section="identifiers" onChange={(fields) => changeVariant(0, fields)} /></div>}
                    {currentSection === "shipping" && simpleVariant &&
                        <div className="grid gap-4 sm:grid-cols-2"><VariantFields variant={simpleVariant} section="shipping" onChange={(fields) => changeVariant(0, fields)} /></div>}
                    {currentSection === "attributes" && <div className="space-y-4">
                        {choices.catalogAttributes.length === 0 && <p className="text-sm text-slate-600">Create an attribute with values before generating variations.</p>}
                        {choices.catalogAttributes.map((attribute) => {
                            const options = attribute.values.flatMap(({ id, label }) => id === undefined ? [] : [{ value: id, label }]);
                            if (!options.length) return null;
                            const optionIds = new Set(options.map(({ value }) => value));
                            return <SelectField key={attribute.id} label={attribute.name} isMulti
                                value={form.attributeValueIds.filter((id) => optionIds.has(id))} options={options}
                                onChange={(value) => setForm((previous) => ({
                                    ...previous,
                                    attributeValueIds: [...previous.attributeValueIds.filter((id) => !optionIds.has(id)),
                                        ...(Array.isArray(value) ? value.map(Number) : [])],
                                }))} />;
                        })}
                        <Button type="button" variant="outline" onClick={generate}>Generate Variations</Button>
                    </div>}
                    {currentSection === "variations" && <div className="space-y-3">
                        {form.variants.length === 0 && <div className="rounded-lg border border-dashed p-4 text-sm text-slate-600">
                            Select attribute values to generate variations.
                            <Button type="button" variant="link" onClick={() => setActiveSection("attributes")}>Choose attributes</Button>
                        </div>}
                        {form.variants.map((variant, index) => <details key={key(variant.optionValueIds)} className="group rounded-lg border border-slate-200">
                            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-3 text-sm focus-visible:outline-2 focus-visible:outline-brand-blue [&::-webkit-details-marker]:hidden">
                                <ChevronDown aria-hidden="true" className="size-4 shrink-0 -rotate-90 group-open:rotate-0" />
                                <strong className="min-w-0 flex-1 break-words text-slate-800">{variant.optionValueIds.map((id) => labelById.get(id) ?? `Value #${id}`).join(" · ")}</strong>
                                <span className="text-slate-500">{variant.sku || "No SKU"}</span>
                                <span className={variant.isActive ? "text-emerald-800" : "text-slate-500"}>{variant.isActive ? "Active" : "Inactive"}</span>
                            </summary>
                            <div className="space-y-4 border-t p-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    {(["identifiers", "pricing", "shipping"] as const).map((section) =>
                                        <VariantFields key={section} variant={variant} section={section} onChange={(fields) => changeVariant(index, fields)} />)}
                                </div>
                                <ProductGallery images={variant.images} onChange={(images) => changeVariant(index, { images })} canBrowse={canBrowse} />
                                <Button type="button" variant="destructive"
                                    onClick={() => change("variants", form.variants.filter((_, i) => index !== i))}>Remove Variation</Button>
                            </div>
                        </details>)}
                    </div>}
                </CatalogPanel>
                <CatalogPanel title="Search engine listing">
                    <InputField label="SEO Title" value={form.seoTitle ?? ""} onChange={(event) => change("seoTitle", event.target.value)} />
                    <TextareaField label="Meta Description" value={form.metaDescription ?? ""} onChange={(event) => change("metaDescription", event.target.value)} />
                </CatalogPanel>
            </div>
            <aside aria-label="Product settings" className="min-w-0 space-y-4 xl:row-start-1 xl:col-start-2">
                <CatalogPanel title="Publishing">
                    <SelectField label="Status" value={form.status} isClearable={false} options={statuses}
                        onChange={(value) => change("status", value as Product["status"])} />
                    <FormActions name="Product" isEdit={Boolean(product)} isLoading={loading}
                        cancelHref="/products" submitLabel={submitLabel} rightBtn />
                </CatalogPanel>
                <CatalogPanel title="Organization">
                    <SelectField label="Brand" value={form.brandId} options={choices.catalogProductBrands}
                        onChange={(value) => change("brandId", selectionId(value))} />
                    <SelectField label="Categories" value={form.categoryIds} isMulti options={choices.catalogProductCategories.map((row) =>
                        ({ value: row.id, label: `${"— ".repeat(Math.min(row.depth, 12))}${row.name}` }))}
                        onChange={(value) => change("categoryIds", Array.isArray(value) ? value.map(Number) : [])} />
                </CatalogPanel>
                <CatalogPanel title="Product images">
                    <ProductGallery images={form.images} onChange={(images) => change("images", images)} canBrowse={canBrowse} />
                </CatalogPanel>
                {simpleVariant && <CatalogPanel title="SKU images">
                    <ProductGallery images={simpleVariant.images} onChange={(images) => changeVariant(0, { images })} canBrowse={canBrowse} />
                </CatalogPanel>}
            </aside>
        </form>
    </section>;
}

function VariantFields({ variant, section, onChange }: {
    variant: Variant;
    section: "identifiers" | "pricing" | "shipping";
    onChange: (fields: Partial<Variant>) => void;
}) {
    if (section === "identifiers") return <>
        <InputField label="SKU" required value={variant.sku} onChange={(event) => onChange({ sku: event.target.value })} />
        <InputField label="Barcode" value={variant.barcode ?? ""} onChange={(event) => onChange({ barcode: event.target.value })} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={variant.isActive}
            onChange={(event) => onChange({ isActive: event.target.checked })} /> Active SKU</label>
    </>;
    if (section === "pricing") return <>
        <InputField label="Price" required value={variant.price} onChange={(event) => onChange({ price: event.target.value })} />
        <InputField label="Cost" value={variant.cost ?? ""} onChange={(event) => onChange({ cost: event.target.value })} />
    </>;
    return measures.map(([field, label]) => <InputField key={field} type="number" min={0} label={label} value={variant[field] ?? ""}
        onChange={(event) => onChange({ [field]: event.target.value ? Number(event.target.value) : null })} />);
}
