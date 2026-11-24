import prisma from "../lib/prisma.js";
import { invalidCatalogInput } from "./catalogService.js";
import { inventoryTransaction, recordMovement, stockQuantity } from "./inventoryService.js";

type ReservationLine = { balanceId: number; quantity: number };
type Resolution = "COMMITTED" | "RELEASED" | "EXPIRED";
const includeItems = { items: { orderBy: { inventoryBalanceId: "asc" } } } as const;

export function reserveStock(reservationKey: string, expiresAt: Date, lines: ReservationLine[]) {
    if (!/^[a-z0-9][a-z0-9:_-]{0,190}$/.test(reservationKey)) invalidCatalogInput("Enter a valid reservation key.");
    if (!Number.isFinite(expiresAt.getTime())) invalidCatalogInput("Enter a valid stock hold expiry.");
    if (!lines.length || lines.length > 100) invalidCatalogInput("Choose 1–100 stock lines to reserve.");
    const quantities = new Map<number, number>();
    for (const { balanceId, quantity } of lines) {
        stockQuantity(balanceId, "Balance ID");
        stockQuantity(quantity, "Reserved quantity");
        quantities.set(balanceId, stockQuantity((quantities.get(balanceId) ?? 0) + quantity, "Reserved quantity"));
    }
    const sorted = [...quantities].sort(([a], [b]) => a - b);
    return inventoryTransaction(async (tx) => {
        const existing = await tx.stockReservation.findUnique({ where: { reservationKey }, include: includeItems });
        if (existing) {
            if (existing.expiresAt.getTime() !== expiresAt.getTime() || existing.items.length !== sorted.length ||
                existing.items.some((item, i) => item.inventoryBalanceId !== sorted[i][0] || item.quantity !== sorted[i][1])) {
                invalidCatalogInput("This reservation key has already been used with different stock or expiry.");
            }
            return existing;
        }
        if (expiresAt <= new Date()) invalidCatalogInput("The stock hold expiry must be in the future.");
        const reservation = await tx.stockReservation.create({ data: { reservationKey, expiresAt } });
        for (const [id, quantity] of sorted) {
            const balance = await tx.inventoryBalance.findUnique({
                where: { id }, include: { location: { select: { isActive: true } }, variant: { select: { isActive: true, stockPolicy: true } } },
            });
            if (!balance?.location.isActive || !balance.variant.isActive || balance.variant.stockPolicy === "OUT_OF_STOCK") invalidCatalogInput("This SKU or location is unavailable.");
            const item = await tx.stockReservationItem.create({ data: {
                stockReservationId: reservation.id, inventoryBalanceId: id, quantity,
            } });
            await recordMovement(tx, balance, {
                movementType: "RESERVE", operationKey: `reserve:${reservation.id}:${item.id}`,
                onHandDelta: 0, reservedDelta: quantity, stockReservationItemId: item.id,
            });
        }
        return tx.stockReservation.findUniqueOrThrow({ where: { id: reservation.id }, include: includeItems });
    });
}

function resolveStock(reservationKey: string, outcome: Resolution) {
    return inventoryTransaction(async (tx) => {
        const reservation = await tx.stockReservation.findUnique({
            where: { reservationKey },
            include: { items: { orderBy: { inventoryBalanceId: "asc" }, include: { balance: true } } },
        });
        if (!reservation) invalidCatalogInput("The stock hold does not exist.");
        if (reservation.status !== "ACTIVE") {
            if (outcome === "EXPIRED" || reservation.status === outcome) return reservation.status;
            invalidCatalogInput("The stock hold has already been resolved.");
        }
        const now = new Date();
        if (outcome === "EXPIRED" && reservation.expiresAt > now) return reservation.status;
        if (outcome === "COMMITTED" && reservation.expiresAt <= now) invalidCatalogInput("The stock hold expired before checkout completed.");
        await tx.stockReservation.update({ where: { id: reservation.id }, data: { status: outcome, resolvedAt: now } });
        for (const item of reservation.items) {
            await recordMovement(tx, item.balance, {
                movementType: outcome === "COMMITTED" ? "COMMIT" : outcome === "RELEASED" ? "RELEASE" : "EXPIRE",
                operationKey: `resolve:${reservation.id}:${item.id}`,
                onHandDelta: outcome === "COMMITTED" ? -item.quantity : 0, reservedDelta: -item.quantity,
                stockReservationItemId: item.id,
            });
        }
        return outcome;
    });
}

export const commitStock = (reservationKey: string) => resolveStock(reservationKey, "COMMITTED");
export const releaseStock = (reservationKey: string) => resolveStock(reservationKey, "RELEASED");

export async function expireStockReservations() {
    const entries = await prisma.stockReservation.findMany({
        where: { status: "ACTIVE", expiresAt: { lte: new Date() } },
        orderBy: [{ expiresAt: "asc" }, { id: "asc" }], take: 100,
        select: { reservationKey: true },
    });
    for (const { reservationKey } of entries) {
        try {
            await resolveStock(reservationKey, "EXPIRED");
        } catch (error) {
            console.error("Failed to expire a stock reservation", error);
        }
    }
}

export function startStockReservationExpiry() {
    let running = false;
    const tick = async () => {
        if (running) return;
        running = true;
        try {
            await expireStockReservations();
        } catch (error) {
            console.error("Stock reservation expiry failed", error);
        } finally {
            running = false;
        }
    };
    setInterval(() => void tick(), 60_000).unref();
    void tick();
}
