"use client";

import { useMutation, useQuery } from "@apollo/client/react";
import { Boxes, ChevronDown, Fingerprint, Layers3, ListTree, Settings2, Trash2, Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import slugify from "slugify";
import { toast } from "sonner";
import Breadcrumb from "@/components/CommonComps/Breadcrumb";
import MediaPicker from "@/components/Catalog/MediaPicker";
import DeleteAlertModal from "@/components/Modals/DeleteAlertModal";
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
import ProductPanel from "./ProductPanel";
import ProductVariantInventory from "./ProductVariantInventory";
import ProductDescriptionEditor from "./ProductDescriptionEditor";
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
    { id: "inventory", label: "Inventory", icon: Boxes },
    { id: "shipping", label: "Shipping", icon: Truck },
    { id: "attributes", label: "Attributes", icon: Layers3 },
    { id: "variations", label: "Variations", icon: ListTree },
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
        canViewStock={hasPermission(user, PERMISSIONS.INVENTORY.VIEW) || hasPermission(user, PERMISSIONS.INVENTORY.ADJUST)}
        canAdjustStock={hasPermission(user, PERMISSIONS.INVENTORY.ADJUST)}
        canBrowse={hasPermission(user, PERMISSIONS.MEDIA.VIEW)} canUpload={hasPermission(user, PERMISSIONS.MEDIA.ADD)} />;
}

function ProductForm({ product, choices, canBrowse, canUpload, canViewStock, canAdjustStock }: {
    product?: Product | null; choices: ProductChoices; canBrowse: boolean; canUpload: boolean;
    canViewStock: boolean; canAdjustStock: boolean;
}) {
    const router = useRouter();
    const [form, setForm] = useState<Omit<Product, "id">>(product ?? emptyProduct);
    const [activeSection, setActiveSection] = useState<ProductSection>("general");
    const [openedVariations, setOpenedVariations] = useState<Set<string>>(() => new Set());
    const [variationToDelete, setVariationToDelete] = useState<{ key: string; label: string } | null>(null);
    const [pendingGeneration, setPendingGeneration] = useState<{ variants: Variant[]; removed: number } | null>(null);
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
        const variants = combinations.map((values) => selected.get(key(values)) ?? emptyVariant(values));
        const retained = new Set(variants.map((variant) => key(variant.optionValueIds)));
        const removed = form.variants.filter((variant) => !retained.has(key(variant.optionValueIds))).length;
        if (removed) {
            setPendingGeneration({ variants, removed });
            return;
        }
        change("variants", variants);
        setActiveSection("variations");
    }

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const requestedStatus = submitter?.getAttribute("value");
        const status = requestedStatus === "DRAFT" || requestedStatus === "PUBLISHED" || requestedStatus === "ARCHIVED"
            ? requestedStatus : form.status;
        const { images, variants, ...fields } = form;
        // Existing records include an ID that belongs in the mutation argument.
        const { id: _id, __typename: _type, ...productFields } = fields as typeof fields & { id?: number; __typename?: string };
        void _id;
        void _type;
        try {
            await save({ variables: { ...(product ? { id: product.id } : {}), input: {
                ...productFields, status, mediaIds: images.map(({ id }) => id),
                variants: variants.map(({ id, sku, barcode, price, cost, weightG, lengthMm, widthMm, heightMm, isActive, optionValueIds, images }) =>
                    ({ id, sku, barcode, price, cost, weightG, lengthMm, widthMm, heightMm, isActive, optionValueIds,
                        mediaIds: images.map((image) => image.id) })),
            } } });
            toast.success(product ? "Product updated." : "Product created.");
            router.push("/products");
        } catch (error) { toast.error(getGraphQLError(error)); }
    }

    const heading = product ? "Edit Product" : "Add New Product";
    const slug = slugify(form.slug.trim() || form.name.trim(), { lower: true, strict: true, trim: true });
    const simple = form.type === "SIMPLE";
    const simpleVariant = simple ? form.variants[0] : undefined;
    const sections = productSections.filter(({ id }) =>
        simple ? id !== "attributes" && id !== "variations" && (id !== "inventory" || canViewStock)
            : id !== "identifiers" && id !== "shipping" && id !== "inventory");
    const currentSection = sections.some(({ id }) => id === activeSection) ? activeSection : "general";
    const mainActionStatus = form.status === "DRAFT" && product?.status !== "PUBLISHED" ? "PUBLISHED" : form.status;
    const submitLabel = mainActionStatus === "ARCHIVED" ? "Archive"
        : mainActionStatus === "DRAFT" ? "Save Draft"
        : product?.status === "PUBLISHED" ? "Update" : "Publish";

    return <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{heading}</h1>
            <Breadcrumb items={[{ label: "Products", href: "/products" }, { label: heading }]} />
        </div>
        <form onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_18rem] min-[1500px]:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-4">
                <div className="[&_input]:h-12 [&_input]:rounded-lg [&_input]:text-base">
                    <InputField label="Product name" required value={form.name} placeholder="Enter product name"
                        onChange={(event) => change("name", event.target.value)} />
                </div>
                <div className="max-w-lg">
                    <InputField label="Slug" value={form.slug} placeholder="Generated from the product name"
                        onChange={(event) => change("slug", event.target.value)} />
                    <p className="mt-2 flex flex-wrap items-baseline gap-2 text-sm text-slate-600">
                        <span className="font-medium text-slate-700">Permalink</span>
                        <code className="break-all rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-800">
                            /products/{slug || "product-slug"}
                        </code>
                    </p>
                </div>
                <ProductPanel title="Product description">
                    <ProductDescriptionEditor value={form.description ?? ""} onChange={(html) => change("description", html)} />
                </ProductPanel>
                <ProductPanel title="Product data" flush action={<div className="w-44">
                    <SelectField label="Product type" hideLabel value={form.type} isClearable={false} disabled={Boolean(product)}
                        options={[{ value: "SIMPLE", label: "Simple product" }, { value: "VARIABLE", label: "Variable product" }]}
                        onChange={(value) => {
                            setForm((previous) => ({ ...previous, type: value === "VARIABLE" ? "VARIABLE" : "SIMPLE",
                                attributeValueIds: [], variants: value === "VARIABLE" ? [] : [emptyVariant()] }));
                            setActiveSection("general");
                        }} />
                </div>}>
                    <div className="grid min-w-0 lg:grid-cols-[9rem_minmax(0,1fr)] xl:grid-cols-[10.5rem_minmax(0,1fr)]">
                        <nav aria-label="Product data sections" className="flex flex-wrap content-start gap-1 border-b border-slate-200 bg-slate-50 p-2 lg:flex-col lg:border-r lg:border-b-0">
                            {sections.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={id === currentSection}
                                onClick={() => setActiveSection(id)}
                                className="flex items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-brand-blue aria-pressed:bg-blue-50 aria-pressed:font-semibold aria-pressed:text-brand-blue-dark">
                                <Icon className="size-4 shrink-0" aria-hidden="true" />{label}
                            </button>)}
                        </nav>
                        <div className="min-w-0 space-y-4 p-4 sm:min-h-52">
                            {currentSection === "general" && <div className="grid gap-4 sm:grid-cols-2">
                                <SelectField label="Tax Class" value={form.taxClassId} options={choices.taxClasses.filter(({ id, isActive }) => isActive || id === form.taxClassId)}
                                    onChange={(value) => change("taxClassId", selectionId(value))} />
                                {simpleVariant && <VariantFields variant={simpleVariant} section="pricing" onChange={(fields) => changeVariant(0, fields)} />}
                            </div>}
                            {currentSection === "identifiers" && simpleVariant &&
                                <div className="grid gap-4 sm:grid-cols-2"><VariantFields variant={simpleVariant} section="identifiers" onChange={(fields) => changeVariant(0, fields)} /></div>}
                            {currentSection === "inventory" &&
                                <ProductVariantInventory key={simpleVariant?.id} variantId={simpleVariant?.id} canAdjust={canAdjustStock} />}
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
                                {form.variants.map((variant, index) => {
                                    const variantKey = key(variant.optionValueIds);
                                    const label = variant.optionValueIds.map((id) => labelById.get(id) ?? `Value #${id}`).join(" · ");
                                    return <div key={variantKey} className="relative">
                                        <details className="group rounded-lg border border-slate-200" onToggle={(event) => {
                                            if (canViewStock && event.currentTarget.open && !openedVariations.has(variantKey)) {
                                                setOpenedVariations((previous) => new Set(previous).add(variantKey));
                                            }
                                        }}>
                                            <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-2 rounded-lg bg-slate-50 py-3 pl-3 pr-14 text-sm focus-visible:outline-2 focus-visible:outline-brand-blue [&::-webkit-details-marker]:hidden">
                                                <ChevronDown aria-hidden="true" className="size-4 shrink-0 -rotate-90 group-open:rotate-0" />
                                                <strong className="min-w-0 flex-1 break-words text-slate-800">{label}</strong>
                                                <span className="text-slate-500">{variant.sku || "No SKU"}</span>
                                                <span className={variant.isActive ? "text-emerald-800" : "text-slate-500"}>{variant.isActive ? "Active" : "Inactive"}</span>
                                            </summary>
                                            <div className="space-y-4 border-t p-4">
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    {(["identifiers", "pricing", "shipping"] as const).map((section) =>
                                                        <VariantFields key={section} variant={variant} section={section} onChange={(fields) => changeVariant(index, fields)} />)}
                                                </div>
                                                {canViewStock && openedVariations.has(variantKey) &&
                                                    <ProductVariantInventory variantId={variant.id} canAdjust={canAdjustStock} />}
                                                <ProductGallery images={variant.images} onChange={(images) => changeVariant(index, { images })} canBrowse={canBrowse} canUpload={canUpload} />
                                            </div>
                                        </details>
                                        <Button type="button" variant="destructive" size="icon-sm" className="absolute right-2 top-1.5"
                                            aria-label={`Delete variation ${label}`} title={`Delete variation ${label}`} disabled={loading}
                                            onClick={() => setVariationToDelete({ key: variantKey, label })}><Trash2 aria-hidden="true" /></Button>
                                    </div>;
                                })}
                            </div>}
                        </div>
                    </div>
                </ProductPanel>
                <ProductPanel title="Product short description">
                    <TextareaField label="Short description" value={form.shortDescription ?? ""} onChange={(event) => change("shortDescription", event.target.value)} />
                </ProductPanel>
                <ProductPanel title="Search engine listing">
                    <InputField label="SEO Title" value={form.seoTitle ?? ""} onChange={(event) => change("seoTitle", event.target.value)} />
                    <TextareaField label="Meta Description" value={form.metaDescription ?? ""} onChange={(event) => change("metaDescription", event.target.value)} />
                </ProductPanel>
            </div>
            <aside aria-label="Product settings" className="min-w-0 space-y-4">
                <ProductPanel title="Publish">
                    {product?.status !== "PUBLISHED" && <Button type="submit" value="DRAFT" variant="outline" size="sm" disabled={loading}>Save Draft</Button>}
                    <SelectField label="Status" value={form.status} isClearable={false} options={statuses}
                        onChange={(value) => change("status", value as Product["status"])} />
                    <div className="-mx-4 -mb-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 rounded-b-xl bg-slate-50 px-4 py-3">
                        <Button variant="outline" nativeButton={false} render={<Link href="/products" />}>Cancel</Button>
                        <Button type="submit" value={mainActionStatus} disabled={loading}>{loading ? "Saving…" : submitLabel}</Button>
                    </div>
                </ProductPanel>
                <ProductPanel title="Product image">
                    <MediaPicker label="Set product image" value={form.images[0] ?? null} canBrowse={canBrowse} canUpload={canUpload}
                        onChange={(image) => setForm((previous) => ({
                            ...previous,
                            images: image ? [image, ...previous.images.slice(1).filter((item) => item.id !== image.id)]
                                : previous.images.slice(1),
                        }))} />
                </ProductPanel>
                <ProductPanel title="Product gallery">
                    <ProductGallery images={form.images.slice(1)} onChange={(images) => setForm((previous) => ({
                        ...previous, images: previous.images.length ? [previous.images[0], ...images.filter(({ id }) => id !== previous.images[0].id)] : images,
                    }))} canBrowse={canBrowse} canUpload={canUpload} featuredFirst={false} limit={29} excludedIds={form.images[0] ? [form.images[0].id] : []} />
                </ProductPanel>
                <ProductPanel title="Product categories">
                    <fieldset className="max-h-48 space-y-2 overflow-y-auto">
                        <legend className="sr-only">Choose product categories</legend>
                        {!choices.catalogProductCategories.length && <p className="text-sm text-slate-600">No categories available.</p>}
                        {choices.catalogProductCategories.map(({ id, name, depth }) =>
                            <label key={id} style={{ paddingInlineStart: Math.min(depth, 8) * 8 }} className="flex items-start gap-2 text-sm">
                                <input type="checkbox" className="mt-0.5 accent-brand-blue" checked={form.categoryIds.includes(id)}
                                    onChange={(event) => change("categoryIds", event.target.checked
                                        ? [...form.categoryIds, id] : form.categoryIds.filter((categoryId) => categoryId !== id))} />
                                <span className="min-w-0 break-words">{name}</span>
                            </label>)}
                    </fieldset>
                </ProductPanel>
                <ProductPanel title="Product brand">
                    <SelectField label="Brand" value={form.brandId} options={choices.catalogProductBrands}
                        onChange={(value) => change("brandId", selectionId(value))} />
                </ProductPanel>

            </aside>
        </form>
        {variationToDelete && <DeleteAlertModal isOpen name={`variation ${variationToDelete.label}`}
            description="This variation will be removed when you save the product."
            onClose={() => setVariationToDelete(null)}
            onConfirm={() => setForm((previous) => ({
                ...previous, variants: previous.variants.filter((variant) => key(variant.optionValueIds) !== variationToDelete.key),
            }))} />}
        {pendingGeneration && <DeleteAlertModal isOpen name="Regenerate variations?" action="Continue"
            description={`The new selection removes ${pendingGeneration.removed} existing ${pendingGeneration.removed === 1 ? "variation" : "variations"} from this form. The changes take effect when you save the product.`}
            onClose={() => setPendingGeneration(null)}
            onConfirm={() => { change("variants", pendingGeneration.variants); setActiveSection("variations"); }} />}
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
