import type { MediaAssetWhereInput } from "../generated/prisma/models.js";
import prisma from "../lib/prisma.js";
import storageService, { type MediaImageUpload } from "./storageService.js";
import { catalogPage, catalogPageSize, catalogSlug, catalogText, invalidCatalogInput } from "./catalogService.js";

const relations = {
    tags: { include: { mediaTag: true }, orderBy: { mediaTag: { name: "asc" } } },
    categoryImages: { select: { id: true, name: true }, orderBy: { id: "asc" } },
    productImages: { select: { product: { select: { id: true, name: true } } } },
    variantImages: { select: { variant: { select: { id: true, sku: true } } } },
    brandLogos: { select: { id: true, name: true }, orderBy: { id: "asc" } },
} as const;

export type MediaInput = { altText?: string | null; tags: string[] };

function metadata(input: MediaInput) {
    if (input.tags.length > 20) invalidCatalogInput("Choose up to 20 tags.");
    const unique = new Map<string, string>();
    for (const raw of input.tags) {
        const name = catalogText(raw, "Tag", 80);
        if (name) unique.set(catalogSlug(name, 100), name);
    }

    const tags = [...unique].sort(([left], [right]) => left.localeCompare(right)).map(([slug, name]) => ({
        mediaTag: { connectOrCreate: { where: { slug }, create: { slug, name } } },
    }));
    return { altText: catalogText(input.altText, "Alt text", 255), tags };
}

export const mediaService = {
    async list(search: string, tag: string | null, first: number, after: number | null) {
        const size = catalogPageSize(first);
        const query = search.trim();
        const where: MediaAssetWhereInput = {
            ...(after !== null ? { id: { lt: after } } : {}),
            ...(tag ? { tags: { some: { mediaTag: { slug: tag } } } } : {}),
            ...(query ? { OR: [
                { originalFilename: { contains: query } },
                { altText: { contains: query } },
            ] } : {}),
        };
        const rows = await prisma.mediaAsset.findMany({
            where, take: size + 1, orderBy: { id: "desc" }, include: relations,
        });
        return catalogPage(rows, size);
    },

    get(id: number) {
        return prisma.mediaAsset.findUnique({ where: { id }, include: relations });
    },

    async upload(file: MediaImageUpload, input: MediaInput, adminId: number) {
        const { altText, tags } = metadata(input);
        const uploaded = await storageService.uploadMediaImage(file);
        try {
            return await prisma.mediaAsset.create({
                data: { ...uploaded, altText, uploadedByAdminId: adminId, tags: { create: tags } },
                include: relations,
            });
        } catch (error) {
            await storageService.deleteFile(uploaded.storageKey).catch(console.error);
            throw error;
        }
    },

    async update(id: number, input: MediaInput) {
        const { altText, tags } = metadata(input);
        return prisma.mediaAsset.update({
            where: { id },
            data: { altText, tags: { deleteMany: {}, create: tags } },
            include: relations,
        });
    },

    async remove(id: number) {
        const asset = await this.get(id);
        if (!asset) return true;
        const usage = [...asset.categoryImages.map(({ name }) => `category "${name}"`),
            ...asset.brandLogos.map(({ name }) => `brand "${name}"`),
            ...asset.productImages.map(({ product }) => `product "${product.name}"`),
            ...asset.variantImages.map(({ variant }) => `variant "${variant.sku}"`)];
        if (usage.length) invalidCatalogInput(`This image is in use by ${usage.join(", ")}.`);
        try {
            await prisma.mediaAsset.delete({ where: { id } });
        } catch (error) {
            if (typeof error === "object" && error !== null && "code" in error) {
                if (error.code === "P2025") return true;
                if (error.code === "P2003") invalidCatalogInput("This image is in use and cannot be deleted.");
            }
            throw error;
        }
        await storageService.deleteFile(asset.storageKey).catch(console.error);
        return true;
    },
};
