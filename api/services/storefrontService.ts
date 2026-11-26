import { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { catalogService, invalidCatalogInput } from "./catalogService.js";
import { sellableStockQuantity } from "./inventoryService.js";
import { resolvePricingCurrency } from "./pricingCurrencyService.js";
import { getPricingSettings } from "./pricingRulesService.js";

export const publicProductFilter = {
    status: "PUBLISHED",
    variants: { some: { isActive: true } },
    OR: [{ brandId: null }, { brand: { isActive: true } }],
} satisfies Prisma.ProductWhereInput;

export const activeBalances = {
    where: { location: { isActive: true } },
    select: { onHandQuantity: true, reservedQuantity: true },
} satisfies Prisma.ProductVariant$inventoryBalancesArgs;

export async function storefrontPricing(currency?: string | null) {
    const settings = await getPricingSettings();
    return resolvePricingCurrency(settings.currency, currency);
}

export async function storefrontCollections() {
    const [categories, brands] = await Promise.all([
        catalogService.listCategories(true),
        prisma.brand.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    ]);
    return { categories, brands };
}

type CatalogueArgs = {
    search?: string | null; category?: string | null; brand?: string | null;
    sort?: "NEWEST" | "NAME_ASC" | "NAME_DESC" | null;
    page?: number | null; currency?: string | null;
};

export async function storefrontCatalogue(args: CatalogueArgs) {
    const page = args.page ?? 1;
    const pageSize = 24;
    const search = args.search?.trim();
    if (page < 1 || page > 100_000 || (search && search.length > 160)) invalidCatalogInput("Check the search text or page number.");
    const [pricing, collections] = await Promise.all([storefrontPricing(args.currency), storefrontCollections()]);
    const category = collections.categories.find(({ slug }) => slug === args.category);
    const brand = collections.brands.find(({ slug }) => slug === args.brand);
    if ((args.category && !category) || (args.brand && !brand)) {
        return { currency: pricing.currency, total: 0, pageSize, products: [] };
    }

    const categoryIds = new Set<number>();
    if (category) {
        const pending = [category.id];
        for (const id of pending) {
            if (categoryIds.has(id)) continue;
            categoryIds.add(id);
            for (const child of collections.categories) if (child.parentId === id) pending.push(child.id);
        }
    }

    const where: Prisma.ProductWhereInput = {
        ...publicProductFilter,
        ...(category && { categories: { some: { categoryId: { in: [...categoryIds] } } } }),
        ...(brand && { brandId: brand.id }),
        ...(search && { AND: [{ OR: [
            { name: { contains: search } }, { shortDescription: { contains: search } },
            { variants: { some: { isActive: true, sku: { contains: search } } } },
        ] }] }),
    };
    const orderBy: Prisma.ProductOrderByWithRelationInput[] = args.sort === "NAME_ASC"
        ? [{ name: "asc" }, { id: "asc" }]
        : args.sort === "NAME_DESC" ? [{ name: "desc" }, { id: "desc" }] : [{ publishedAt: "desc" }, { id: "desc" }];
    const [total, products] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
            where, orderBy, skip: (page - 1) * pageSize, take: pageSize,
            select: {
                id: true, name: true, slug: true, type: true, brand: { select: { name: true } },
                images: { orderBy: { sortOrder: "asc" }, take: 1, include: { media: true } },
                variants: { where: { isActive: true }, orderBy: { price: "asc" }, select: {
                    id: true, price: true, isActive: true, stockPolicy: true, inventoryBalances: activeBalances,
                    images: { orderBy: { sortOrder: "asc" }, take: 1, include: { media: true } },
                } },
            },
        }),
    ]);
    return {
        currency: pricing.currency, total, pageSize,
        products: products.map(({ images, variants, type, brand: productBrand, ...product }) => ({
            ...product, simpleVariantId: type === "SIMPLE" ? variants[0].id : null,
            simpleQuantityLimit: type === "SIMPLE" ? variants[0].stockPolicy === "BACKORDER" ? 999
                : Math.max(0, Math.min(999, sellableStockQuantity(variants[0], variants[0].inventoryBalances))) : null,
            brandName: productBrand?.name,
            image: images[0]?.media ?? variants.find((variant) => variant.images.length)?.images[0].media,
            minPrice: pricing.format(pricing.convert(variants[0].price)),
            maxPrice: pricing.format(pricing.convert(variants[variants.length - 1].price)),
            stockStatus: variants.some((variant) => sellableStockQuantity(variant, variant.inventoryBalances) > 0)
                ? "IN_STOCK" : variants.some((variant) => variant.stockPolicy === "BACKORDER") ? "BACKORDER" : "OUT_OF_STOCK",
        })),
    };
}
