import { assertInputObjectType, type GraphQLResolveInfo } from "graphql";
import { exportProductsCsv, importProductsCsv } from "../../services/productCsvService.js";
import { checkPermission } from "../../middleware/permissionMiddleware.js";
import prisma from "../../lib/prisma.js";
import { deleteAttribute, listAttributes, saveAttribute, type AttributeInput } from "../../services/attributeService.js";
import { catalogService } from "../../services/catalogService.js";
import { deleteProduct, getProduct, listProducts, listTaxClasses, publicProduct, saveProduct, type ProductInput } from "../../services/productService.js";

const productPermissions = ["list-products", "add-products", "edit-products"];
const imageResolvers = { images: (row: { images: { media: unknown }[] }) => row.images.map(({ media }) => media) };
const variantResolvers = { ...imageResolvers, price: (variant: { price: { toFixed(n: number): string } }) => variant.price.toFixed(2) };

export default {
    types: {
        ProductListItem: {
            ...imageResolvers,
            variantCount: (row: { _count: { variants: number } }) => row._count.variants,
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
        catalogProducts: checkPermission("list-products")((_: unknown, args: Parameters<typeof listProducts>[0]) => listProducts(args)),
        catalogProduct: checkPermission("edit-products")((_: unknown, { id }: { id: number }) => getProduct(id)),
        publicProduct: (_: unknown, { slug }: { slug: string }) => publicProduct(slug),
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
    },
};
