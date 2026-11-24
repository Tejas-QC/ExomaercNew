import { GraphQLError } from "graphql";
import slugify from "slugify";
import type { Category } from "../generated/prisma/client.js";
import type { BrandWhereInput } from "../generated/prisma/models.js";
import prisma from "../lib/prisma.js";

type CatalogInput = {
    name: string;
    slug?: string | null;
    description?: string | null;
    isActive: boolean;
    seoTitle?: string | null;
    metaDescription?: string | null;
};

export type CategoryInput = CatalogInput & {
    parentId?: number | null;
    imageMediaId?: number | null;
    sortOrder: number;
};

export type BrandInput = CatalogInput & { logoMediaId?: number | null };

export function invalidCatalogInput(message: string): never {
    throw new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });
}

export function catalogText(value: string | null | undefined, label: string, max: number) {
    const text = value?.trim() || null;
    if (text && text.length > max) invalidCatalogInput(`${label} must be ${max} characters or fewer.`);
    return text;
}

export function catalogSlug(value: string, max: number) {
    const slug = slugify(value, { lower: true, strict: true, trim: true });
    if (!slug || slug.length > max) invalidCatalogInput(`Enter a valid slug of up to ${max} characters.`);
    return slug;
}

function normalizedCatalog(input: CatalogInput) {
    const name = catalogText(input.name, "Name", 160);
    if (!name) invalidCatalogInput("Name is required.");
    return {
        name,
        slug: catalogSlug(input.slug?.trim() || name, 191),
        description: catalogText(input.description, "Description", 10000),
        seoTitle: catalogText(input.seoTitle, "SEO title", 160),
        metaDescription: catalogText(input.metaDescription, "Meta description", 320),
        isActive: input.isActive,
    };
}

export function catalogPage<T extends { id: number }>(rows: T[], first: number) {
    const data = rows.slice(0, first);
    return { data, pageInfo: { hasNextPage: rows.length > first, endCursor: data.at(-1)?.id ?? null } };
}

export function catalogPageSize(first: number) {
    return Math.max(1, Math.min(100, first));
}

function errorCode(error: unknown) {
    return typeof error === "object" && error !== null && "code" in error ? error.code : null;
}

async function saveCatalog<T>(save: () => Promise<T>) {
    try {
        return await save();
    } catch (error) {
        switch (errorCode(error)) {
            case "P2002": invalidCatalogInput("This slug is already in use.");
            case "P2003": invalidCatalogInput("The selected image or category is no longer available.");
            case "P2025": invalidCatalogInput("This catalog record no longer exists.");
            case "P2034": invalidCatalogInput("The catalog changed while saving. Please try again.");
            default: throw error;
        }
    }
}

type CategoryRow<T> = T & { depth: number; effectiveActive: boolean };
const categoryImage = { image: true } as const;

function orderedCategories<T extends Category>(rows: T[]): CategoryRow<T>[] {
    const children = new Map<number | null, T[]>();
    const ordered: CategoryRow<T>[] = [];
    for (const category of rows) {
        const siblings = children.get(category.parentId) ?? [];
        siblings.push(category);
        children.set(category.parentId, siblings);
    }
    const stack: CategoryRow<T>[] = (children.get(null) ?? []).slice().reverse()
        .map((row) => ({ ...row, depth: 0, effectiveActive: row.isActive }));
    while (stack.length) {
        const row = stack.pop()!;
        ordered.push(row);
        for (const child of (children.get(row.id) ?? []).slice().reverse()) {
            stack.push({ ...child, depth: row.depth + 1, effectiveActive: row.effectiveActive && child.isActive });
        }
    }
    return ordered;
}

export const catalogService = {
    async listCategories(publicOnly = false) {
        const rows = await prisma.category.findMany({
            orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
            include: categoryImage,
        });
        const ordered = orderedCategories(rows);
        return publicOnly ? ordered.filter((row) => row.effectiveActive) : ordered;
    },

    async saveCategory(id: number | null, input: CategoryInput) {
        const { parentId = null, imageMediaId = null, sortOrder } = input;
        if (sortOrder < 0) invalidCatalogInput("Sort order must be zero or greater.");
        const data = { ...normalizedCatalog(input), parentId, imageMediaId, sortOrder };
        return saveCatalog(() => prisma.$transaction(async (tx) => {
            // The serializable transaction prevents concurrent moves from creating a cycle.
            let ancestorId = parentId;
            let ancestorsActive = true;
            const visited = new Set<number>();
            while (ancestorId !== null) {
                if (ancestorId === id || visited.has(ancestorId)) {
                    invalidCatalogInput("A category cannot move under itself or one of its descendants.");
                }
                visited.add(ancestorId);
                const parent = await tx.category.findUnique({
                    where: { id: ancestorId }, select: { parentId: true, isActive: true },
                });
                if (!parent) invalidCatalogInput("The parent category no longer exists.");
                ancestorsActive = ancestorsActive && parent.isActive;
                ancestorId = parent.parentId;
            }
            const row = id === null
                ? await tx.category.create({ data, include: categoryImage })
                : await tx.category.update({ where: { id }, data, include: categoryImage });
            return { ...row, depth: visited.size, effectiveActive: ancestorsActive && row.isActive };
        }, { isolationLevel: "Serializable" }));
    },

    async getBrand(id: number) {
        return prisma.brand.findUnique({ where: { id }, include: { logo: true } });
    },

    async removeCategory(id: number) {
        try {
            await prisma.category.delete({ where: { id } });
        } catch (error) {
            if (errorCode(error) === "P2025") return true;
            if (errorCode(error) === "P2003") {
                const child = await prisma.category.findFirst({ where: { parentId: id }, select: { id: true } });
                invalidCatalogInput(child
                    ? "Move or delete the subcategories before deleting this category."
                    : "This category is in use and cannot be deleted.");
            }
            throw error;
        }
        return true;
    },

    async listBrands(search: string, first: number, after: number | null, publicOnly = false) {
        const size = catalogPageSize(first);
        const query = search.trim();
        const where: BrandWhereInput = {
            ...(after !== null ? { id: { lt: after } } : {}),
            ...(publicOnly ? { isActive: true } : {}),
            ...(query ? { OR: [{ name: { contains: query } }, { slug: { contains: query } }] } : {}),
        };
        const rows = await prisma.brand.findMany({
            where, take: size + 1, orderBy: { id: "desc" }, include: { logo: true },
        });
        return catalogPage(rows, size);
    },

    async saveBrand(id: number | null, input: BrandInput) {
        const data = { ...normalizedCatalog(input), logoMediaId: input.logoMediaId ?? null };
        return saveCatalog(() => id === null
            ? prisma.brand.create({ data, include: { logo: true } })
            : prisma.brand.update({ where: { id }, data, include: { logo: true } }));
    },

    async removeBrand(id: number) {
        try {
            await prisma.brand.delete({ where: { id } });
        } catch (error) {
            if (errorCode(error) === "P2025") return true;
            if (errorCode(error) === "P2003") invalidCatalogInput("This brand is in use and cannot be deleted.");
            throw error;
        }
        return true;
    },
};
