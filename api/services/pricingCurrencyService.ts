import { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { invalidCatalogInput } from "./catalogService.js";

export async function resolvePricingCurrency(base: string, requested?: string | null) {
    const currency = requested?.trim().toUpperCase() || base;
    const exchange = currency === base ? null : await prisma.pricingCurrency.findFirst({
        where: { code: currency, isActive: true }, select: { rate: true },
    });
    if (currency !== base && !exchange) invalidCatalogInput("Choose an enabled currency.");
    const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
    const round = (value: Prisma.Decimal) => value.toDecimalPlaces(digits, Prisma.Decimal.ROUND_HALF_UP);
    const convert = (value: Prisma.Decimal) => round(exchange ? value.mul(exchange.rate) : value);
    return { currency, digits, round, convert, format: (amount: Prisma.Decimal) => amount.toFixed(digits) };
}
