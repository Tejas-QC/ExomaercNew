import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { env } from "../utils/env.js";
import { invalidCatalogInput } from "./catalogService.js";
import { inventoryTransaction, sellableStockQuantity } from "./inventoryService.js";
import { activeBalances, publicProductFilter, storefrontPricing } from "./storefrontService.js";

export type CartContext = { req: Request; res: Response; customer: { id: number } | null };
const cookieName = "storeCartToken";
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: env.NODE_ENV === "production", path: "/" };
const lineLimit = 100;
const quantityLimit = 999;
type Entry = { variantId: number; quantity: number };
type CartChange = Entry & { mode: "SET" | "ADD" };

function guestToken({ req }: CartContext) {
    const token: unknown = req.cookies?.[cookieName];
    return typeof token === "string" && /^[a-f0-9-]{36}$/.test(token) ? token : null;
}

async function cartEntries(db: Prisma.TransactionClient, owner: string): Promise<Entry[]> {
    const cart = await db.storeCart.findUnique({ where: { owner } });
    return (cart?.items as Entry[] | undefined) ?? [];
}

async function renderCart(entries: Entry[], pricing: Awaited<ReturnType<typeof storefrontPricing>>) {
    const variants = await prisma.productVariant.findMany({
        where: { id: { in: entries.map(({ variantId }) => variantId) }, isActive: true, product: publicProductFilter },
        include: {
            images: { orderBy: { sortOrder: "asc" }, take: 1, include: { media: true } },
            product: { select: { name: true, slug: true,
                images: { orderBy: { sortOrder: "asc" }, take: 1, include: { media: true } },
            } },
            inventoryBalances: activeBalances,
        },
    });
    const byId = new Map(variants.map((variant) => [variant.id, variant]));
    let subtotal = new Prisma.Decimal(0);
    const lines = entries.map((entry) => {
        const variant = byId.get(entry.variantId);
        if (!variant) return { ...entry, availableQuantity: 0, purchasable: false, backorder: false };
        const availableQuantity = Math.max(0, sellableStockQuantity(variant, variant.inventoryBalances));
        const backorder = variant.stockPolicy === "BACKORDER";
        const purchasable = backorder || entry.quantity <= availableQuantity;
        const price = pricing.convert(variant.price);
        const total = price.mul(entry.quantity);
        if (purchasable) subtotal = subtotal.add(total);
        return { ...entry, name: variant.product.name, slug: variant.product.slug, sku: variant.sku,
            image: variant.images[0]?.media ?? variant.product.images[0]?.media,
            availableQuantity, backorder, purchasable, unitPrice: pricing.format(price), total: pricing.format(total) };
    });
    return { currency: pricing.currency, lines, subtotal: pricing.format(subtotal) };
}

export async function getStoreCart(context: CartContext, currency?: string | null) {
    const token = guestToken(context);
    const owner = context.customer ? `customer:${context.customer.id}` : token && `guest:${token}`;
    const [entries, pricing] = await Promise.all([
        owner ? cartEntries(prisma, owner) : [], storefrontPricing(currency),
    ]);
    return renderCart(entries, pricing);
}

export async function updateStoreCart(context: CartContext, currency?: string | null, change?: CartChange) {
    if (change && (change.variantId < 1 || change.quantity < (change.mode === "ADD" ? 1 : 0) || change.quantity > quantityLimit)) {
        invalidCatalogInput("Enter a valid item and quantity.");
    }
    const existingToken = guestToken(context);
    if (!change && (!context.customer || !existingToken)) return getStoreCart(context, currency);
    const pricing = await storefrontPricing(currency);
    const token = existingToken ?? randomUUID();
    const guest = `guest:${token}`;
    const owner = context.customer ? `customer:${context.customer.id}` : guest;

    const { entries, mergedGuest } = await inventoryTransaction(async (tx) => {
        let items = new Map((await cartEntries(tx, owner)).map(({ variantId, quantity }) => [variantId, quantity]));
        let mergedGuest = false;
        if (context.customer && existingToken) {
            const merged = new Map(items);
            for (const { variantId, quantity } of await cartEntries(tx, guest)) {
                merged.set(variantId, Math.min(quantityLimit, (merged.get(variantId) ?? 0) + quantity));
            }
            if (merged.size <= lineLimit) {
                items = merged;
                mergedGuest = true;
                await tx.storeCart.deleteMany({ where: { owner: guest } });
            } else if (!change) {
                invalidCatalogInput("Remove a few items from your account cart before syncing your guest cart.");
            }
        }
        if (change) {
            const { variantId, mode } = change;
            const current = items.get(variantId) ?? 0;
            const quantity = mode === "ADD" ? current + change.quantity : change.quantity;
            if (quantity > quantityLimit) invalidCatalogInput(`Limit of ${quantityLimit} per item.`);
            if (quantity > current) {
                const variant = await tx.productVariant.findFirst({
                    where: { id: variantId, isActive: true, product: publicProductFilter },
                    include: { inventoryBalances: activeBalances },
                });
                if (!variant || (variant.stockPolicy !== "BACKORDER" && quantity > sellableStockQuantity(variant, variant.inventoryBalances))) {
                    invalidCatalogInput("That quantity is no longer available.");
                }
            }
            if (quantity) items.set(variantId, quantity);
            else items.delete(variantId);
        }
        if (items.size > lineLimit) invalidCatalogInput(`A cart supports up to ${lineLimit} different items. Remove an item before adding more.`);
        const result = Array.from(items, ([variantId, quantity]) => ({ variantId, quantity }));
        if (result.length) {
            await tx.storeCart.upsert({ where: { owner }, create: { owner, items: result }, update: { items: result } });
        } else {
            await tx.storeCart.deleteMany({ where: { owner } });
        }
        return { entries: result, mergedGuest };
    });
    if (mergedGuest) context.res.clearCookie(cookieName, cookieOptions);
    if (!context.customer && !existingToken) {
        context.res.cookie(cookieName, token, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
    }
    return renderCart(entries, pricing);
}
