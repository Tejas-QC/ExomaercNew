import { Prisma, type InventoryBalance, type InventoryMovementType, type VariantStockPolicy } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { catalogPage, catalogPageSize, catalogText, invalidCatalogInput } from "./catalogService.js";

const maximum = 2_147_483_647;
type Tx = Prisma.TransactionClient;
type SaleStock = { isActive: boolean; stockPolicy: VariantStockPolicy };
export const canSellVariantStock = ({ isActive, stockPolicy }: SaleStock) => isActive && stockPolicy !== "OUT_OF_STOCK";

export function sellableStockQuantity(variant: SaleStock, balances: { onHandQuantity: number; reservedQuantity: number }[]) {
    if (!canSellVariantStock(variant)) return 0;
    return Math.min(maximum, balances.reduce((sum, balance) => sum + balance.onHandQuantity - balance.reservedQuantity, 0));
}
const balanceKey = (productVariantId: number, stockLocationId: number) => ({
    productVariantId_stockLocationId: { productVariantId, stockLocationId },
});

export function stockQuantity(value: number, label: string, minimum = 1) {
    if (!Number.isInteger(value) || value < minimum || value > maximum) {
        invalidCatalogInput(`${label} must be a whole number from ${minimum} to ${maximum}.`);
    }
    return value;
}

export async function inventoryTransaction<T>(run: (tx: Tx) => Promise<T>): Promise<T> {
    for (let attempt = 0; ; attempt++) {
        try {
            return await prisma.$transaction(run, { isolationLevel: "Serializable", timeout: 15_000 });
        } catch (error) {
            if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
            if (error.code === "P2034" || error.code === "P2002") {
                if (attempt < 3) {
                    await new Promise((resolve) => setTimeout(resolve, 20 * (attempt + 1)));
                    continue;
                }
                invalidCatalogInput("The stock changed concurrently or the code is already in use. Refresh and try again.");
            }
            if (error.code === "P2003" || error.code === "P2025") invalidCatalogInput("The selected stock record no longer exists.");
            throw error;
        }
    }
}

export function listStockLocations() {
    return prisma.stockLocation.findMany({ orderBy: [{ name: "asc" }, { id: "asc" }] });
}

export function saveStockLocation(input: { id?: number | null; code: string; name: string; description?: string | null; isActive: boolean }) {
    const code = catalogText(input.code, "Location code", 50)?.toUpperCase();
    const name = catalogText(input.name, "Location name", 120);
    if (!code || !/^[A-Z0-9][A-Z0-9_-]*$/.test(code) || !name) invalidCatalogInput("Enter a name and a code using letters, numbers, hyphens or underscores.");
    const data = { code, name, description: catalogText(input.description, "Description", 255), isActive: input.isActive };
    return inventoryTransaction(async (tx) => {
        const duplicate = await tx.stockLocation.findUnique({ where: { code } });
        if (duplicate && duplicate.id !== input.id) invalidCatalogInput("This location code is already in use.");
        if (input.id == null) return tx.stockLocation.create({ data });
        const existing = await tx.stockLocation.findUnique({ where: { id: input.id } });
        if (existing?.code === "MAIN" && code !== "MAIN") invalidCatalogInput("The main location code cannot be changed.");
        if (!data.isActive && await tx.inventoryBalance.findFirst({
            where: { stockLocationId: input.id, OR: [{ onHandQuantity: { gt: 0 } }, { reservedQuantity: { gt: 0 } }] },
        })) invalidCatalogInput("Clear the location’s stock and reservations before deactivating it.");
        return tx.stockLocation.update({ where: { id: input.id }, data });
    });
}

export function deleteStockLocation(id: number) {
    return inventoryTransaction(async (tx) => {
        const location = await tx.stockLocation.findUnique({ where: { id }, select: { code: true } });
        if (!location) return true;
        if (location.code === "MAIN") invalidCatalogInput("The Main stock location cannot be deleted.");
        const balance = await tx.inventoryBalance.findFirst({
            where: { stockLocationId: id, OR: [
                { onHandQuantity: { gt: 0 } },
                { reservedQuantity: { gt: 0 } },
                { movements: { some: {} } },
                { reservationItems: { some: {} } },
            ] },
            select: { id: true },
        });
        if (balance) invalidCatalogInput("This location has stock or inventory history. Clear its stock and deactivate it instead.");
        await tx.inventoryBalance.deleteMany({ where: { stockLocationId: id } });
        await tx.stockLocation.delete({ where: { id } });
        return true;
    });
}

export async function activeLocation(tx: Tx, id: number) {
    const location = await tx.stockLocation.findUnique({ where: { id }, select: { isActive: true } });
    if (!location?.isActive) invalidCatalogInput("Choose an active stock location.");
}

export async function ensureBalance(tx: Tx, variantId: number, locationId: number) {
    if (!await tx.productVariant.findUnique({ where: { id: variantId }, select: { id: true } })) {
        invalidCatalogInput("The selected SKU no longer exists.");
    }
    return tx.inventoryBalance.upsert({
        where: balanceKey(variantId, locationId), update: {},
        create: { productVariantId: variantId, stockLocationId: locationId },
    });
}

type Movement = {
    operationKey: string; movementType: InventoryMovementType; onHandDelta: number; reservedDelta: number;
    reason?: string | null; reference?: string | null; performedByAdminId?: number; stockReservationItemId?: number;
};

export async function recordMovement(tx: Tx, balance: InventoryBalance, movement: Movement) {
    const onHandAfter = stockQuantity(balance.onHandQuantity + movement.onHandDelta, "On-hand stock", 0);
    const reservedAfter = stockQuantity(balance.reservedQuantity + movement.reservedDelta, "Reserved stock", 0);
    if (reservedAfter > onHandAfter) invalidCatalogInput("There are not enough available units for this operation.");
    await tx.inventoryBalance.update({
        where: { id: balance.id }, data: { onHandQuantity: onHandAfter, reservedQuantity: reservedAfter },
    });
    return tx.inventoryMovement.create({ data: {
        ...movement, inventoryBalanceId: balance.id, onHandAfter, reservedAfter,
    } });
}

function requestKey(value: string) {
    if (!/^[a-z0-9-]{16,80}$/.test(value)) invalidCatalogInput("Enter a valid stock operation key.");
    return value;
}

type StockChange = {
    variantId: number; locationId: number; movementType: "OPENING" | "RECEIPT" | "ADJUSTMENT";
    quantity: number; reason?: string | null; reference?: string | null; operationKey: string;
};

export function adjustStock(input: StockChange, adminId: number) {
    const { variantId, locationId, movementType, quantity } = input;
    stockQuantity(Math.abs(quantity), "Quantity");
    const reason = catalogText(input.reason, "Reason", 255);
    if (movementType === "ADJUSTMENT" && !reason) invalidCatalogInput("Enter a reason for this stock adjustment.");
    if (movementType !== "ADJUSTMENT" && quantity < 0) invalidCatalogInput("Opening and received quantities must be positive.");
    const reference = catalogText(input.reference, "Reference", 100);
    const operationKey = `manual:${requestKey(input.operationKey)}`;
    return inventoryTransaction(async (tx) => {
        const prior = await tx.inventoryMovement.findUnique({ where: { operationKey }, include: { balance: true } });
        if (prior) {
            if (prior.balance.productVariantId !== variantId || prior.balance.stockLocationId !== locationId ||
                prior.onHandDelta !== quantity || prior.movementType !== movementType || prior.reason !== reason ||
                prior.reference !== reference || prior.performedByAdminId !== adminId) invalidCatalogInput("This stock operation key has already been used.");
            return prior.id;
        }
        await activeLocation(tx, locationId);
        const balance = await ensureBalance(tx, variantId, locationId);
        if (movementType === "OPENING" && await tx.inventoryMovement.findFirst({ where: { inventoryBalanceId: balance.id } })) {
            invalidCatalogInput("Opening stock can only be recorded before the first stock movement.");
        }
        return (await recordMovement(tx, balance, {
            operationKey, movementType, onHandDelta: quantity, reservedDelta: 0, reason, reference, performedByAdminId: adminId,
        })).id;
    });
}

type StockTransfer = {
    variantId: number; fromLocationId: number; toLocationId: number; quantity: number; reason?: string | null; operationKey: string;
};

export function transferStock(input: StockTransfer, adminId: number) {
    const { variantId, fromLocationId, toLocationId, quantity } = input;
    if (fromLocationId === toLocationId) invalidCatalogInput("Choose two different locations.");
    stockQuantity(quantity, "Quantity");
    const reason = catalogText(input.reason, "Reason", 255);
    const reference = `transfer:${requestKey(input.operationKey)}`;
    return inventoryTransaction(async (tx) => {
        const outKey = `${reference}:out`;
        const prior = await tx.inventoryMovement.findUnique({ where: { operationKey: outKey }, include: { balance: true } });
        if (prior) {
            const destination = await tx.inventoryMovement.findUnique({ where: { operationKey: `${reference}:in` }, include: { balance: true } });
            if (prior.balance.productVariantId !== variantId || prior.balance.stockLocationId !== fromLocationId ||
                destination?.balance.stockLocationId !== toLocationId || prior.onHandDelta !== -quantity ||
                prior.reason !== reason || prior.performedByAdminId !== adminId) invalidCatalogInput("This transfer key has already been used.");
            return prior.id;
        }
        const locations = [fromLocationId, toLocationId].sort((a, b) => a - b);
        const balances = new Map<number, InventoryBalance>();
        for (const locationId of locations) {
            await activeLocation(tx, locationId);
            balances.set(locationId, await ensureBalance(tx, variantId, locationId));
        }
        const source = balances.get(fromLocationId)!;
        if (source.onHandQuantity - source.reservedQuantity < quantity) invalidCatalogInput("There are not enough available units to transfer.");
        let outgoingId = 0;
        for (const locationId of locations) {
            const outgoing = locationId === fromLocationId;
            const movement = await recordMovement(tx, balances.get(locationId)!, {
                movementType: outgoing ? "TRANSFER_OUT" : "TRANSFER_IN", operationKey: outgoing ? outKey : `${reference}:in`,
                onHandDelta: outgoing ? -quantity : quantity, reservedDelta: 0, reason, reference, performedByAdminId: adminId,
            });
            if (outgoing) outgoingId = movement.id;
        }
        return outgoingId;
    });
}

export function setLowStockThreshold(variantId: number, locationId: number, threshold: number | null) {
    if (threshold !== null) stockQuantity(threshold, "Low-stock threshold", 0);
    return inventoryTransaction(async (tx) => {
        await activeLocation(tx, locationId);
        const balance = await ensureBalance(tx, variantId, locationId);
        await tx.inventoryBalance.update({ where: { id: balance.id }, data: { lowStockThreshold: threshold } });
        return true;
    });
}

type InventoryRow = {
    id: number; productId: number; productName: string; sku: string; barcode: string | null;
    onHandQuantity: number; reservedQuantity: number; availableQuantity: number; sellableQuantity: number; lowStockThreshold: number | null;
};

export async function listStock(input: { locationId: number; variantId?: number | null; search: string; level?: "IN_STOCK" | "LOW" | "OUT" | null; first: number; after?: number | null }) {
    const first = catalogPageSize(input.first);
    const search = input.search.trim();
    const available = Prisma.sql`COALESCE(b.on_hand_quantity - b.reserved_quantity, 0)`;
    const sellable = Prisma.sql`CASE WHEN l.is_active = 1 AND v.is_active = 1 AND v.stock_policy <> 'OUT_OF_STOCK'
        THEN ${available} ELSE 0 END`;
    const levels = {
        IN_STOCK: Prisma.sql`AND ${sellable} > 0`,
        LOW: Prisma.sql`AND ${sellable} > 0 AND ${sellable} <= b.low_stock_threshold`,
        OUT: Prisma.sql`AND ${sellable} = 0`,
    };
    const rows = await prisma.$queryRaw<InventoryRow[]>`
        SELECT v.id, p.id AS productId, p.name AS productName, v.sku, v.barcode,
            COALESCE(b.on_hand_quantity, 0) AS onHandQuantity, COALESCE(b.reserved_quantity, 0) AS reservedQuantity,
            ${available} AS availableQuantity, ${sellable} AS sellableQuantity, b.low_stock_threshold AS lowStockThreshold
        FROM product_variants v JOIN products p ON p.id = v.product_id
        JOIN stock_locations l ON l.id = ${input.locationId}
        LEFT JOIN inventory_balances b ON b.product_variant_id = v.id AND b.stock_location_id = l.id
        WHERE (${input.after ?? null} IS NULL OR v.id < ${input.after ?? null})
            ${input.variantId == null ? Prisma.empty : Prisma.sql`AND v.id = ${input.variantId}`}
            AND (${search} = '' OR LOCATE(${search}, p.name) > 0 OR LOCATE(${search}, v.sku) > 0 OR LOCATE(${search}, v.barcode) > 0)
            ${input.level ? levels[input.level] : Prisma.empty}
        ORDER BY v.id DESC LIMIT ${first + 1}`;
    return catalogPage(rows.map((row) => ({ ...row, onHandQuantity: Number(row.onHandQuantity),
        reservedQuantity: Number(row.reservedQuantity), availableQuantity: Number(row.availableQuantity), sellableQuantity: Number(row.sellableQuantity),
    })), first);
}

export async function listStockHistory(input: { locationId?: number | null; search: string; type?: InventoryMovementType | null;
    from?: string | null; to?: string | null; first: number; after?: number | null }) {
    const { locationId, after, type } = input;
    function day(value: string | null | undefined) {
        if (!value) return undefined;
        const date = new Date(`${value}T00:00:00.000Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
            invalidCatalogInput("Enter a valid date.");
        }
        return date;
    }
    const from = day(input.from);
    const to = day(input.to);
    if (from && to && from > to) invalidCatalogInput("The end date must be on or after the start date.");
    if (to) to.setUTCDate(to.getUTCDate() + 1);
    const first = catalogPageSize(input.first);
    const search = input.search.trim();
    const rows = await prisma.inventoryMovement.findMany({
        where: {
            id: after == null ? undefined : { lt: after }, movementType: type ?? undefined,
            createdAt: { gte: from, lt: to },
            balance: { stockLocationId: locationId ?? undefined, ...(search ? { variant: { OR: [
                { sku: { contains: search } }, { product: { name: { contains: search } } },
            ] } } : {}) },
        },
        orderBy: { id: "desc" }, take: first + 1,
        include: { balance: { include: { variant: { select: { sku: true, product: { select: { name: true } } } }, location: true } },
            performedBy: { select: { firstName: true, lastName: true } } },
    });
    return catalogPage(rows.map(({ balance, performedBy, ...row }) => ({
        ...row, sku: balance.variant.sku, productName: balance.variant.product.name, locationName: balance.location.name,
        performedBy: performedBy && `${performedBy.firstName} ${performedBy.lastName}`,
        createdAt: row.createdAt.toISOString(),
    })), first);
}

export async function getVariantStock(variantId: number) {
    const [variant, locations] = await Promise.all([
        prisma.productVariant.findUnique({ where: { id: variantId }, select: { stockPolicy: true, isActive: true } }),
        prisma.stockLocation.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, select: {
            id: true, name: true, code: true,
            balances: { where: { productVariantId: variantId }, select: { onHandQuantity: true, reservedQuantity: true } },
        } }),
    ]);
    if (!variant) invalidCatalogInput("This SKU no longer exists.");
    return {
        policy: variant.stockPolicy,
        sellableQuantity: sellableStockQuantity(variant, locations.flatMap(({ balances }) => balances)),
        locations: locations.map(({ balances, ...location }) => ({
            ...location,
            onHand: balances[0]?.onHandQuantity ?? 0,
            reserved: balances[0]?.reservedQuantity ?? 0,
            sellableQuantity: sellableStockQuantity(variant, balances),
        })),
    };
}

export function setVariantStockPolicy(variantId: number, policy: VariantStockPolicy) {
    return inventoryTransaction(async (tx) => {
        await tx.productVariant.update({ where: { id: variantId }, data: { stockPolicy: policy } });
        return true;
    });
}
