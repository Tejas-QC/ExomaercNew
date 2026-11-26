import { productDescription } from "../../services/productDescription.js";
import { getPricingSettings } from "../../services/pricingRulesService.js";
import { resolvePricingCurrency } from "../../services/pricingCurrencyService.js";
import { assertInputObjectType, type GraphQLResolveInfo } from "graphql";
import { exportProductsCsv, importProductsCsv } from "../../services/productCsvService.js";
import { checkPermission } from "../../middleware/permissionMiddleware.js";
import { Prisma, type VariantStockPolicy } from "../../generated/prisma/client.js";
import prisma from "../../lib/prisma.js";
import { deleteAttribute, listAttributes, saveAttribute, type AttributeInput } from "../../services/attributeService.js";
import { sellableStockQuantity } from "../../services/inventoryService.js";
import { catalogService } from "../../services/catalogService.js";
import { deleteProduct, deleteProducts, getProduct, listProducts, listTaxClasses, publicProduct, saveProduct,
    updateProductStatuses, type ProductInput, type ProductStatus } from "../../services/productService.js";

const productPermissions = ["list-products", "add-products", "edit-products"];
const imageResolvers = { images: (row: { images: { media: unknown }[] }) => row.images.map(({ media }) => media) };
const variantResolvers = { ...imageResolvers, price: (variant: { price: { toFixed(n: number): string } }) => variant.price.toFixed(2) };

function priceBoundary(variants: { price: Prisma.Decimal }[], bound: "min" | "max") {
    let result = variants[0]?.price;
    for (const { price } of variants.slice(1)) {
        if (bound === "min" ? price.lessThan(result) : price.greaterThan(result)) result = price;
    }
    return result?.toFixed(2) ?? null;
}

export default {
    types: {
        ProductListItem: {
            ...imageResolvers,
            variantCount: (row: { variants: unknown[] }) => row.variants.length,
            sku: (row: { variants: { sku: string }[] }) => row.variants.length === 1 ? row.variants[0].sku : null,
            variantSkus: (row: { variants: { sku: string }[] }) => row.variants.map(({ sku }) => sku),
            minPrice: (row: { displayMin: string | null }) => row.displayMin,
            maxPrice: (row: { displayMax: string | null }) => row.displayMax,
            categories: (row: { categories: { category: unknown }[] }) => row.categories.map(({ category }) => category),
            updatedAt: (row: { updatedAt: Date }) => row.updatedAt.toISOString(),
        },
        Product: {
            ...imageResolvers,
            categoryIds: (row: { categories: { categoryId: number }[] }) => row.categories.map(({ categoryId }) => categoryId),
            attributeValueIds: (row: { attributeValues: { attributeValueId: number }[] }) =>
                row.attributeValues.map(({ attributeValueId }) => attributeValueId),
        },
        ProductVariant: {
            ...variantResolvers,
            cost: (row: { cost: { toFixed(n: number): string } | null }) => row.cost?.toFixed(2) ?? null,
            optionValueIds: (row: { options: { attributeValueId: number }[] }) =>
                row.options.map(({ attributeValueId }) => attributeValueId),
        },
        PublicProduct: imageResolvers,
        PublicProductVariant: {
            ...variantResolvers,
            price: ({ displayPrice }: { displayPrice: string }) => displayPrice,
            availableQuantity: (variant: { isActive: boolean; stockPolicy: VariantStockPolicy;
                inventoryBalances: { onHandQuantity: number; reservedQuantity: number }[] }) =>
                sellableStockQuantity(variant, variant.inventoryBalances),
            options: (row: { options: { value: { label: string; attribute: { name: string } } }[] }) =>
                row.options.map(({ value }) => ({ attribute: value.attribute.name, value: value.label })),
        },
    },
    Query: {
        exportProductCsv: checkPermission("export-products")(
            (_: unknown, { after = null }: { after?: number | null }) => exportProductsCsv(after),
        ),
        catalogAttributes: checkPermission("list-attributes", "edit-attributes", ...productPermissions)(() => listAttributes()),
        taxClasses: checkPermission(...productPermissions)(() => listTaxClasses()),
        catalogProductBrands: checkPermission(...productPermissions)(() => prisma.brand.findMany({ orderBy: { name: "asc" }, include: { logo: true } })),
        catalogProductCategories: checkPermission(...productPermissions)(() => catalogService.listCategories()),
        catalogProducts: checkPermission("list-products")(async (_: unknown, args: Parameters<typeof listProducts>[0] & { currency?: string | null }) => {
            const [page, settings] = await Promise.all([listProducts(args), getPricingSettings()]);
            const pricing = await resolvePricingCurrency(settings.currency, args.currency);
            const display = (amount: string | null) => amount === null ? null : pricing.format(pricing.convert(new Prisma.Decimal(amount)));
            return { ...page, data: page.data.map((row) => ({ ...row, currency: pricing.currency,
                displayMin: display(priceBoundary(row.variants, "min")), displayMax: display(priceBoundary(row.variants, "max")),
            })) };
        }),
        catalogProduct: checkPermission("edit-products")((_: unknown, { id }: { id: number }) => getProduct(id)),
        publicProduct: async (_: unknown, { slug, currency }: { slug: string; currency?: string | null }) => {
            const product = await publicProduct(slug);
            if (!product) return null;
            const settings = await getPricingSettings();
            const pricing = await resolvePricingCurrency(settings.currency, currency);
            return { ...product, description: productDescription(product.description), currency: pricing.currency,
                variants: product.variants.map((variant) => ({ ...variant, displayPrice: pricing.format(pricing.convert(variant.price)) })),
            };
        },
    },
    Mutation: {
        importProductCsv: checkPermission("import-products")(
            (_: unknown, { csv }: { csv: string }, context: { admin: { ability: { can(action: string, subject: string): boolean } } }, info: GraphQLResolveInfo) =>
                importProductsCsv(csv, assertInputObjectType(info.schema.getType("ProductInput")), (action) => context.admin.ability.can(action, "all")),
        ),
        createAttribute: checkPermission("add-attributes")((_: unknown, { input }: { input: AttributeInput }) => saveAttribute(null, input)),
        updateAttribute: checkPermission("edit-attributes")((_: unknown, { id, input }: { id: number; input: AttributeInput }) => saveAttribute(id, input)),
        deleteAttribute: checkPermission("delete-attributes")((_: unknown, { id }: { id: number }) => deleteAttribute(id)),
        createProduct: checkPermission("add-products")((_: unknown, { input }: { input: ProductInput }) => saveProduct(null, input)),
        updateProduct: checkPermission("edit-products")((_: unknown, { id, input }: { id: number; input: ProductInput }) => saveProduct(id, input)),
        deleteProduct: checkPermission("delete-products")((_: unknown, { id }: { id: number }) => deleteProduct(id)),
        updateProductStatuses: checkPermission("edit-products")((_: unknown, { ids, status }: { ids: number[]; status: ProductStatus }) =>
            updateProductStatuses(ids, status)),
        deleteProducts: checkPermission("delete-products")((_: unknown, { ids }: { ids: number[] }) => deleteProducts(ids)),
    },
};
