import { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { catalogPage, catalogPageSize, catalogSlug, catalogText, invalidCatalogInput } from "./catalogService.js";
import { order, productWrite } from "./attributeService.js";
import { canSellVariantStock, sellableStockQuantity } from "./inventoryService.js";
import { productDescription } from "./productDescription.js";

type ProductType = "SIMPLE" | "VARIABLE";
export type ProductStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type VariantInput = {
    id?: number | null;
    sku: string;
    barcode?: string | null;
    price: string;
    cost?: string | null;
    weightG?: number | null;
    lengthMm?: number | null;
    widthMm?: number | null;
    heightMm?: number | null;
    isActive: boolean;
    optionValueIds: number[];
    mediaIds: number[];
};

export type ProductInput = {
    name: string;
    slug?: string | null;
    type: ProductType;
    status: ProductStatus;
    brandId?: number | null;
    taxClassId?: number | null;
    shortDescription?: string | null;
    description?: string | null;
    seoTitle?: string | null;
    metaDescription?: string | null;
    categoryIds: number[];
    attributeValueIds: number[];
    mediaIds: number[];
    variants: VariantInput[];
};

const media = { include: { media: true }, orderBy: { sortOrder: "asc" } } as const;
const variantOrder: Prisma.ProductVariantOrderByWithRelationInput[] = [{ sortOrder: "asc" }, { id: "asc" }];
export const productDetails = {
    categories: true, attributeValues: true, images: media,
    variants: { orderBy: variantOrder, include: { options: true, images: media } },
} satisfies Prisma.ProductInclude;

function ids(values: number[], label: string, max: number) {
    if (values.length > max || new Set(values).size !== values.length || values.some((id) => !Number.isInteger(id) || id <= 0)) {
        invalidCatalogInput(`${label} must contain up to ${max} unique selections.`);
    }
    return values;
}

function selectedProducts(productIds: number[]) {
    if (!productIds.length) invalidCatalogInput("Select at least one product.");
    return { id: { in: ids(productIds, "Products", 100) } };
}

function money(value: string | null | undefined, label: string, required = false) {
    const text = value?.trim();
    if (!text && !required) return null;
    if (!text || !validProductAmount(text)) {
        invalidCatalogInput(`${label} must be a non-negative amount with up to two decimal places.`);
    }
    return new Prisma.Decimal(text);
}

export function validProductAmount(value: string) {
    return /^\d{1,10}(?:\.\d{1,2})?$/.test(value);
}

function measure(value: number | null | undefined) {
    if (value == null) return null;
    return order(value);
}

function gallery(mediaIds: number[]) {
    return ids(mediaIds, "Images", 30).map((mediaAssetId, sortOrder) => ({ mediaAssetId, sortOrder }));
}

export function getProduct(id: number) {
    return prisma.product.findUnique({ where: { id }, include: productDetails });
}

export async function listProducts(filters: {
    search: string; status?: ProductStatus | null; brandId?: number | null; categoryId?: number | null;
    first: number; after?: number | null;
}) {
    const take = catalogPageSize(filters.first);
    const search = filters.search.trim();
    const rows = await prisma.product.findMany({
        where: {
            ...(filters.after != null ? { id: { lt: filters.after } } : {}),
            status: filters.status ?? undefined,
            brandId: filters.brandId ?? undefined,
            ...(filters.categoryId != null ? { categories: { some: { categoryId: filters.categoryId } } } : {}),
            ...(search ? { OR: [
                { name: { contains: search } }, { slug: { contains: search } },
                { variants: { some: { OR: [{ sku: { contains: search } }, { barcode: { contains: search } }] } } },
            ] } : {}),
        },
        orderBy: { id: "desc" }, take: take + 1,
        include: {
            brand: true,
            images: { ...media, take: 1 },
            categories: { select: { category: { select: { id: true, name: true } } }, orderBy: { category: { name: "asc" } } },
            variants: { orderBy: variantOrder, select: {
                sku: true, price: true, isActive: true, stockPolicy: true,
                inventoryBalances: { where: { location: { isActive: true } },
                    select: { onHandQuantity: true, reservedQuantity: true, lowStockThreshold: true } },
            } },
        },
    });
    return catalogPage(rows.map((product) => {
        const sellable = product.variants.filter(canSellVariantStock);
        const balances = sellable.flatMap(({ inventoryBalances }) => inventoryBalances);
        const available = balances.map(({ onHandQuantity, reservedQuantity, lowStockThreshold }) => ({
            quantity: onHandQuantity - reservedQuantity, lowStockThreshold,
        }));
        const sellableQuantity = Math.min(2_147_483_647, sellable.reduce((sum, variant) => sum + sellableStockQuantity(variant, variant.inventoryBalances), 0));
        const stockStatus = sellableQuantity === 0
            ? sellable.some(({ stockPolicy }) => stockPolicy === "BACKORDER") ? "BACKORDER" : "OUT"
            : available.some(({ quantity, lowStockThreshold }) => quantity > 0 && lowStockThreshold !== null && quantity <= lowStockThreshold) ? "LOW" : "IN_STOCK";
        return { ...product, stockStatus, sellableQuantity };
    }), take);
}

export function listTaxClasses() {
    return prisma.taxClass.findMany({ orderBy: { name: "asc" } });
}

export async function publicProduct(slug: string) {
    return prisma.product.findFirst({
        where: { slug, status: "PUBLISHED", variants: { some: { isActive: true } },
            OR: [{ brandId: null }, { brand: { isActive: true } }] },
        include: { images: media, variants: {
            where: { isActive: true }, orderBy: variantOrder,
            include: { images: media, inventoryBalances: { where: { location: { isActive: true } },
                select: { onHandQuantity: true, reservedQuantity: true } }, options: { orderBy: { attributeId: "asc" },
                include: { value: { include: { attribute: true } } } } },
        } },
    });
}

export async function saveProduct(id: number | null, input: ProductInput) {
    const name = catalogText(input.name, "Name", 160);
    if (!name) invalidCatalogInput("Product name is required.");
    const isSimple = input.type === "SIMPLE";
    if (input.variants.length > 200 || (isSimple && input.variants.length !== 1)) {
        invalidCatalogInput("Simple products require one variant. Variable products support up to 200 variants.");
    }
    if (input.status === "PUBLISHED" && !input.variants.some((variant) => variant.isActive)) {
        invalidCatalogInput("Publish the product with at least one active variant.");
    }
    const options = ids(input.attributeValueIds, "Attribute values", 100);
    if (isSimple && options.length) invalidCatalogInput("Simple products have no variant options.");
    const base = {
        name, slug: catalogSlug(input.slug?.trim() || name, 191), type: input.type, status: input.status,
        brandId: input.brandId ?? null, taxClassId: input.taxClassId ?? null,
        shortDescription: catalogText(input.shortDescription, "Short description", 500),
        description: productDescription(input.description),
        seoTitle: catalogText(input.seoTitle, "SEO title", 160),
        metaDescription: catalogText(input.metaDescription, "Meta description", 320),
    };
    const images = gallery(input.mediaIds);
    const categories = ids(input.categoryIds, "Categories", 100).map((categoryId) => ({ categoryId }));
    return productWrite(() => prisma.$transaction(async (tx) => {
        const existing = id === null ? null : await tx.product.findUnique({
            where: { id }, select: { publishedAt: true, taxClassId: true, variants: { select: { id: true, optionSignature: true, _count: { select: { inventoryBalances: true } } } } },
        });
        if (id !== null && !existing) invalidCatalogInput("This product no longer exists.");
        if (base.taxClassId !== null && base.taxClassId !== existing?.taxClassId &&
            !await tx.taxClass.findFirst({ where: { id: base.taxClassId, isActive: true }, select: { id: true } })) {
            invalidCatalogInput("Choose an active tax class.");
        }
        const values = await tx.attributeValue.findMany({ where: { id: { in: options } }, select: { id: true, attributeId: true } });
        if (values.length !== options.length) invalidCatalogInput("One or more attribute values no longer exist.");
        const attributeIds = new Set(values.map((value) => value.attributeId));
        if (attributeIds.size > 12) invalidCatalogInput("Choose no more than 12 variant attributes.");
        const byId = new Map(values.map(({ id: valueId, attributeId }) => [valueId, attributeId]));
        const variants = input.variants.map((variant, sortOrder) => {
            const sku = catalogText(variant.sku, "SKU", 80)?.toUpperCase();
            if (!sku || sku.length > 80) invalidCatalogInput("Each variant needs a SKU of up to 80 characters.");
            const selections = ids(variant.optionValueIds, "Variant options", 12).map((attributeValueId) => {
                const attributeId = byId.get(attributeValueId);
                if (attributeId === undefined) invalidCatalogInput("Select only values assigned to this product.");
                return { attributeId, attributeValueId };
            }).sort((a, b) => a.attributeId - b.attributeId);
            if (selections.length !== attributeIds.size || (selections.length === 0 && !isSimple) ||
                new Set(selections.map((option) => option.attributeId)).size !== selections.length) {
                invalidCatalogInput("Choose exactly one value per attribute for each variant.");
            }
            const optionSignature = selections.map((option) => option.attributeValueId).join(":");
            const old = existing?.variants.find((record) => record.optionSignature === optionSignature);
            if (variant.id != null && variant.id !== old?.id) invalidCatalogInput("A saved variant cannot be assigned a different option combination.");
            return {
                oldId: old?.id, selections, images: gallery(variant.mediaIds),
                data: { sku, barcode: catalogText(variant.barcode, "Barcode", 80), price: money(variant.price, "Price", true)!,
                    cost: money(variant.cost, "Cost"), weightG: measure(variant.weightG), lengthMm: measure(variant.lengthMm),
                    widthMm: measure(variant.widthMm), heightMm: measure(variant.heightMm),
                    optionSignature, isActive: variant.isActive, sortOrder },
            };
        });
        if (new Set(variants.map(({ data }) => data.optionSignature)).size !== variants.length) {
            invalidCatalogInput("Variant combinations must be unique.");
        }
        const data = { ...base, publishedAt: input.status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : null };
        const product = id === null ? await tx.product.create({ data }) : await tx.product.update({ where: { id }, data });
        await tx.productCategory.deleteMany({ where: { productId: product.id } });
        await tx.productCategory.createMany({ data: categories.map((item) => ({ ...item, productId: product.id })) });
        await tx.productAttributeValue.deleteMany({ where: { productId: product.id } });
        await tx.productAttributeValue.createMany({ data: options.map((attributeValueId) => ({ productId: product.id, attributeValueId })) });
        await tx.productImage.deleteMany({ where: { productId: product.id } });
        await tx.productImage.createMany({ data: images.map((item) => ({ ...item, productId: product.id })) });
        const retainedIds = variants.flatMap(({ oldId }) => oldId === undefined ? [] : [oldId]);
        if (existing?.variants.some((variant) => variant._count.inventoryBalances && !retainedIds.includes(variant.id))) {
            invalidCatalogInput("A variation with inventory records cannot be removed. Mark it inactive instead.");
        }
        await tx.productVariant.deleteMany({ where: { productId: product.id, id: { notIn: retainedIds } } });
        for (const variant of variants) {
            if (variant.oldId === undefined) {
                await tx.productVariant.create({ data: { ...variant.data, productId: product.id,
                    options: { create: variant.selections }, images: { create: variant.images } } });
            } else {
                await tx.productVariant.update({ where: { id: variant.oldId }, data: { ...variant.data,
                    images: { deleteMany: {}, create: variant.images } } });
            }
        }
        return product;
    }, { isolationLevel: "Serializable", timeout: 20_000 }));
}

export function updateProductStatuses(productIds: number[], status: ProductStatus) {
    const where = selectedProducts(productIds);
    return productWrite(() => prisma.$transaction(async (tx) => {
        const products = await tx.product.findMany({
            where,
            select: { name: true, variants: { where: { isActive: true }, take: 1, select: { id: true } } },
        });
        if (products.length !== productIds.length) invalidCatalogInput("One or more selected products no longer exist.");

        if (status === "PUBLISHED") {
            const blocked = products.find(({ variants }) => !variants.length);
            if (blocked) invalidCatalogInput(`"${blocked.name}" needs at least one active variant before publishing.`);

            await tx.product.updateMany({
                where: { ...where, publishedAt: null }, data: { status, publishedAt: new Date() },
            });
            await tx.product.updateMany({ where: { ...where, status: { not: status } }, data: { status } });
        } else {
            await tx.product.updateMany({
                where: { ...where, OR: [{ status: { not: status } }, { publishedAt: { not: null } }] },
                data: { status, publishedAt: null },
            });
        }
        return products.length;
    }, { isolationLevel: "Serializable" }));
}

async function removeProducts(where: Prisma.ProductWhereInput) {
    return productWrite(() => prisma.$transaction(async (tx) => {
        const tracked = await tx.product.findFirst({
            where: { ...where, variants: { some: { inventoryBalances: { some: {} } } } }, select: { name: true },
        });
        if (tracked) invalidCatalogInput(`"${tracked.name}" has inventory records. Archive it instead of deleting it.`);
        return (await tx.product.deleteMany({ where })).count;
    }, { isolationLevel: "Serializable" }));
}

export function deleteProducts(productIds: number[]) {
    return removeProducts(selectedProducts(productIds));
}

export async function deleteProduct(id: number) {
    await removeProducts({ id });
    return true;
}
