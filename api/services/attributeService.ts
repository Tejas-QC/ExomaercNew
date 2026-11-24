import prisma from "../lib/prisma.js";
import { catalogSlug, catalogText, invalidCatalogInput } from "./catalogService.js";

export type AttributeInput = {
    name: string;
    slug?: string | null;
    sortOrder: number;
    values: { id?: number | null; label: string; slug?: string | null; sortOrder: number }[];
};

function readLabel(input: string, field: string) {
    const label = catalogText(input, field, 100);
    if (!label) invalidCatalogInput(`${field} is required.`);
    return label;
}

export function order(value: number) {
    if (!Number.isInteger(value) || value < 0 || value > 2147483647) invalidCatalogInput("Sort order must be a non-negative integer.");
    return value;
}

export async function productWrite<T>(save: () => Promise<T>): Promise<T> {
    try {
        return await save();
    } catch (error) {
        if (typeof error === "object" && error !== null && "code" in error) {
            switch (error.code) {
                case "P2002": invalidCatalogInput("A slug, SKU, barcode, or option combination is already in use.");
                case "P2003": invalidCatalogInput("A selected record is missing or this record is still in use.");
                case "P2025": invalidCatalogInput("This record no longer exists.");
                case "P2034": invalidCatalogInput("Another catalog change is in progress. Please try again.");
            }
        }
        throw error;
    }
}

const attributeDetails = { values: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] } } as const;

export function listAttributes() {
    return prisma.attribute.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
        include: { values: { orderBy: [...attributeDetails.values.orderBy] } } });
}

export async function saveAttribute(id: number | null, input: AttributeInput) {
    const name = readLabel(input.name, "Attribute name");
    if (input.values.length > 100) invalidCatalogInput("An attribute can have at most 100 values.");
    const values = input.values.map((value) => {
        const label = readLabel(value.label, "Value label");
        return { id: value.id ?? null, label, slug: catalogSlug(value.slug?.trim() || label, 100), sortOrder: order(value.sortOrder) };
    });
    if (new Set(values.map((value) => value.slug)).size !== values.length) invalidCatalogInput("Attribute value slugs must be unique.");
    const selectedIds = values.flatMap(({ id: valueId }) => valueId === null ? [] : [valueId]);
    if (new Set(selectedIds).size !== selectedIds.length || (id === null && selectedIds.length)) {
        invalidCatalogInput("Invalid attribute value IDs.");
    }
    const data = { name, slug: catalogSlug(input.slug?.trim() || name, 100), sortOrder: order(input.sortOrder) };
    return productWrite(() => prisma.$transaction(async (tx) => {
        const attribute = id === null ? await tx.attribute.create({ data }) : await tx.attribute.update({ where: { id }, data });
        await tx.attributeValue.deleteMany({ where: { attributeId: attribute.id, id: { notIn: selectedIds } } });
        for (const { id: valueId, ...value } of values) {
            if (valueId === null) await tx.attributeValue.create({ data: { ...value, attributeId: attribute.id } });
            else await tx.attributeValue.update({ where: { id: valueId, attributeId: attribute.id }, data: value });
        }
        return attribute;
    }));
}

export function deleteAttribute(id: number) {
    return productWrite(() => prisma.$transaction(async (tx) => {
        await tx.attributeValue.deleteMany({ where: { attributeId: id } });
        await tx.attribute.deleteMany({ where: { id } });
        return true;
    }));
}
