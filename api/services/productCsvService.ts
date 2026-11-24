import { parse } from "csv-parse/sync";
import { stringify } from "csv-stringify/sync";
import { coerceInputValue, type GraphQLInputObjectType } from "graphql";
import prisma from "../lib/prisma.js";
import { catalogSlug, invalidCatalogInput } from "./catalogService.js";
import { productDetails, saveProduct, validProductAmount, type ProductInput } from "./productService.js";

const baseFields = [
    "slug", "name", "type", "status", "brandId", "taxClassId", "shortDescription", "description",
    "seoTitle", "metaDescription", "categoryIds", "attributeValueIds", "productMediaIds",
] as const;
const variantFields = [
    "sku", "barcode", "price", "cost", "weightG", "lengthMm", "widthMm", "heightMm", "isActive",
    "optionValueIds", "variantMediaIds",
] as const;
const columns = [...baseFields, ...variantFields];
type CsvRow = Record<(typeof columns)[number], string>;
type ImportIssue = { line: number; field: string; message: string };

const list = (values: number[]) => values.join("|");

export async function exportProductsCsv(after: number | null) {
    const size = 20;
    const products = await prisma.product.findMany({
        where: after === null ? undefined : { id: { gt: after } },
        orderBy: { id: "asc" },
        take: size + 1,
        include: productDetails,
    });
    const rows = products.slice(0, size).flatMap((product) => {
        const base = {
            ...product,
            categoryIds: list(product.categories.map(({ categoryId }) => categoryId)),
            attributeValueIds: list(product.attributeValues.map(({ attributeValueId }) => attributeValueId)),
            productMediaIds: list(product.images.map(({ mediaAssetId }) => mediaAssetId)),
        };
        if (!product.variants.length) return [base];
        return product.variants.map((variant) => ({
            ...base,
            sku: variant.sku, barcode: variant.barcode, price: variant.price.toFixed(2), cost: variant.cost?.toFixed(2),
            weightG: variant.weightG, lengthMm: variant.lengthMm, widthMm: variant.widthMm, heightMm: variant.heightMm,
            isActive: String(variant.isActive),
            optionValueIds: list(variant.options.map(({ attributeValueId }) => attributeValueId)),
            variantMediaIds: list(variant.images.map(({ mediaAssetId }) => mediaAssetId)),
        }));
    });
    return {
        csv: stringify(rows, { columns, header: after === null, escape_formulas: true }),
        nextCursor: products.length > size ? products[size - 1].id : null,
    };
}

function optionalNumber(input: string | undefined) {
    if (!input?.trim()) return null;
    if (!/^\d+$/.test(input.trim())) return Number.NaN;
    return Number(input.trim());
}

function parseIds(value: string | undefined) {
    return value?.trim() ? value.split("|").map((part) => optionalNumber(part) ?? Number.NaN) : [];
}

function unescape(value: string | undefined) {
    return value?.replace(/^'(?=[=+@\-\t\r\uFF1D\uFF0B\uFF0D\uFF20])/, "");
}

function groupFields(row: CsvRow, resolveOptions: (value?: string) => number[]) {
    return {
        slug: catalogSlug(unescape(row.slug)?.trim() || unescape(row.name)?.trim() || "", 191),
        name: unescape(row.name) ?? "",
        type: row.type?.trim() || "SIMPLE",
        status: row.status?.trim() || "DRAFT",
        brandId: optionalNumber(row.brandId),
        taxClassId: optionalNumber(row.taxClassId),
        shortDescription: unescape(row.shortDescription),
        description: unescape(row.description),
        seoTitle: unescape(row.seoTitle),
        metaDescription: unescape(row.metaDescription),
        categoryIds: parseIds(row.categoryIds),
        attributeValueIds: resolveOptions(row.attributeValueIds),
        mediaIds: parseIds(row.productMediaIds),
    };
}

function variantFieldsFromRow(row: CsvRow, resolveOptions: (value?: string) => number[]) {
    return {
        sku: unescape(row.sku) ?? "",
        barcode: unescape(row.barcode),
        price: row.price?.trim() || "",
        cost: row.cost?.trim() || null,
        weightG: optionalNumber(row.weightG), lengthMm: optionalNumber(row.lengthMm),
        widthMm: optionalNumber(row.widthMm), heightMm: optionalNumber(row.heightMm),
        isActive: !row.isActive?.trim() || row.isActive.trim() === "true" ? true
            : row.isActive.trim() === "false" ? false : row.isActive,
        optionValueIds: resolveOptions(row.optionValueIds),
        mediaIds: parseIds(row.variantMediaIds),
    };
}

export async function importProductsCsv(csv: string, inputType: GraphQLInputObjectType, can: (permission: string) => boolean) {
    if (Buffer.byteLength(csv) > 64 * 1024) invalidCatalogInput("Import up to 64 KB of CSV at a time.");
    const issues: ImportIssue[] = [];
    let records: { record: CsvRow; info: { lines: number } }[];
    try {
        records = parse(csv, {
            bom: true, skip_empty_lines: true, info: true,
            columns: (header: string[]) => {
                const required = ["slug", "name", "type", "sku", "price"];
                if (new Set(header).size !== header.length || required.some((key) => !header.includes(key))) {
                    throw new Error("Include the slug, name, type, sku, and price headers exactly once.");
                }
                return header;
            },
        });
    } catch (error) {
        const line = typeof error === "object" && error !== null && "lines" in error && typeof error.lines === "number" ? error.lines : 1;
        return { imported: 0, issues: [{ line, field: "csv", message: error instanceof Error ? error.message : "Invalid CSV." }] };
    }
    if (!records.length || records.length > 500) invalidCatalogInput("Import between 1 and 500 product rows.");

    const attributeSlugs = new Set<string>();
    const optionReference = /^([a-z0-9-]+):([a-z0-9-]+)$/;
    for (const { record } of records) {
        for (const field of [record.attributeValueIds, record.optionValueIds]) {
            for (const token of field?.split("|") ?? []) {
                const match = optionReference.exec(token.trim().toLowerCase());
                if (match) attributeSlugs.add(match[1]);
            }
        }
    }
    const attributes = attributeSlugs.size ? await prisma.attribute.findMany({
        where: { slug: { in: [...attributeSlugs] } },
        select: { slug: true, values: { select: { slug: true, id: true } } },
    }) : [];
    const optionIds = new Map<string, number>(attributes.flatMap(({ slug, values }) =>
        values.map((value) => [`${slug}:${value.slug}`, value.id] as const)));
    function resolveOptions(value?: string) {
        if (!value?.trim()) return [];
        return value.split("|").map((entry) => {
            const token = entry.trim().toLowerCase();
            return optionIds.get(token) ?? optionalNumber(token) ?? Number.NaN;
        });
    }

    const groups = new Map<string, {
        product: ReturnType<typeof groupFields>;
        variants: ReturnType<typeof variantFieldsFromRow>[];
        lines: number[];
        variantLines: number[];
        invalid: boolean;
    }>();
    for (const { record, info } of records) {
        try {
            const product = groupFields(record, resolveOptions);
            let group = groups.get(product.slug);
            if (!group) {
                group = { product, variants: [], lines: [], variantLines: [], invalid: false };
                groups.set(product.slug, group);
            }
            group.lines.push(info.lines);
            if (JSON.stringify(group.product) !== JSON.stringify(product)) {
                group.invalid = true;
                issues.push({ line: info.lines, field: "product", message: "Product fields must match across rows with the same slug." });
            }
            const variant = variantFieldsFromRow(record, resolveOptions);
            // Exported drafts may have no variant rows.
            if (variant.sku.trim() || variant.price || product.type !== "VARIABLE" || product.status === "PUBLISHED") {
                group.variants.push(variant);
                group.variantLines.push(info.lines);
                for (const [field, valid] of [
                    ["sku", Boolean(variant.sku.trim()) && variant.sku.trim().toUpperCase().length <= 80],
                    ["price", validProductAmount(variant.price)],
                    ["cost", variant.cost === null || validProductAmount(variant.cost)],
                ] as const) {
                    if (valid) continue;
                    group.invalid = true;
                    issues.push({
                        line: info.lines,
                        field,
                        message: field === "sku" ? "Enter a SKU of up to 80 characters."
                            : `Enter a valid ${field} with up to two decimal places.`,
                    });
                }
            } else if (Object.values(variant).some((value) => value !== true && (Array.isArray(value) ? value.length > 0 : Boolean(value)))) {
                group.invalid = true;
                issues.push({ line: info.lines, field: "sku", message: "Enter a SKU and price to import a variant." });
            }
        } catch (error) {
            issues.push({ line: info.lines, field: "slug", message: error instanceof Error ? error.message : "Invalid slug." });
        }
    }

    let imported = 0;
    for (const [slug, group] of groups) {
        const before = issues.length;
        const values = coerceInputValue({ ...group.product, variants: group.variants }, inputType, (path, _value, error) => {
            const line = path[0] === "variants" && typeof path[1] === "number" ? group.variantLines[path[1]] : group.lines[0];
            const field = path.join(".") || "product";
            const message = path[0] === "attributeValueIds" || path[2] === "optionValueIds"
                ? "Use an existing attribute value ID or attribute-slug:value-slug (for example, color:black)."
                : error.message;
            issues.push({ line, field, message });
        }) as ProductInput;
        if (group.invalid || issues.length !== before) continue;
        try {
            const existing = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
            const permission = existing ? "edit-products" : "add-products";
            if (!can(permission)) invalidCatalogInput(`This role needs ${permission} for this row.`);
            await saveProduct(existing?.id ?? null, values);
            imported++;
        } catch (error) {
            issues.push({ line: group.lines[0], field: "product", message: error instanceof Error ? error.message : "Product could not be imported." });
        }
    }
    return { imported, issues: issues.sort((a, b) => a.line - b.line) };
}
