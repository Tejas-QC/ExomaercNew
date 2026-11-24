import { Prisma, type CouponType, type ShippingMethodType } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { catalogText, invalidCatalogInput } from "./catalogService.js";

export type Destination = { country: string; region?: string | null; postcode?: string | null };
export type DestinationRule = { country: string; region?: string | null; postcodePrefix?: string | null };

function requiredText(value: string, label: string, length: number) {
    const text = catalogText(value, label, length);
    if (!text) invalidCatalogInput(`${label} is required.`);
    return text;
}
export function normalizeDestination(input: Destination) {
    const country = input.country.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(country)) invalidCatalogInput("Enter a two-letter country code.");
    return { country, region: catalogText(input.region, "Region", 80)?.toUpperCase() ?? "",
        postcode: catalogText(input.postcode, "Postcode", 24)?.toUpperCase().replace(/\s/g, "") ?? "" };
}
function normalizeRule(input: DestinationRule) {
    const { country, region, postcode } = normalizeDestination({ ...input, postcode: input.postcodePrefix });
    return { country, region, postcodePrefix: postcode };
}
export function matchDestination(rule: DestinationRule, destination: Required<Destination>) {
    return rule.country === destination.country && (!rule.region || rule.region === destination.region) &&
        (!rule.postcodePrefix || Boolean(destination.postcode?.startsWith(rule.postcodePrefix)));
}
export const specificity = (rule: DestinationRule) => (rule.region ? 1 : 0) + (rule.postcodePrefix ? 100 + rule.postcodePrefix.length : 0);
function decimal(value: string, label: string, scale = 2) {
    if (!new RegExp(`^\\d{1,10}(?:\\.\\d{1,${scale}})?$`).test(value)) invalidCatalogInput(`Enter a valid ${label.toLowerCase()}.`);
    return new Prisma.Decimal(value);
}
function integer(value: number | null | undefined, label: string, min = 0) {
    if (value == null) return null;
    if (!Number.isInteger(value) || value < min || value > 2_147_483_647) invalidCatalogInput(`Enter a valid ${label.toLowerCase()}.`);
    return value;
}
async function save<T>(write: () => Promise<T>) {
    try { return await write(); }
    catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === "P2002") invalidCatalogInput("A record with this code, name, or rule already exists.");
            if (error.code === "P2003" || error.code === "P2025") invalidCatalogInput("A selected record no longer exists or is in use.");
        }
        throw error;
    }
}

export function getPricingSettings() {
    return prisma.pricingSettings.findUniqueOrThrow({ where: { id: 1 } });
}
export function savePricingSettings(pricesIncludeTax: boolean) {
    return prisma.pricingSettings.update({ where: { id: 1 }, data: { pricesIncludeTax } });
}
export const listTaxRates = () => prisma.taxRate.findMany({ orderBy: [{ priority: "desc" }, { id: "asc" }] });
export function saveTaxRate(input: DestinationRule & {
    id?: number | null; taxClassId: number; name: string; percentage: string; priority: number; isActive: boolean;
}) {
    const { id, taxClassId, priority, isActive } = input;
    const percentage = decimal(input.percentage, "Tax percentage", 4);
    if (percentage.gt(100)) invalidCatalogInput("Tax percentage cannot exceed 100.");
    const data = { ...normalizeRule(input), taxClassId, priority, isActive, percentage, name: requiredText(input.name, "Name", 120) };
    return save(() => id == null ? prisma.taxRate.create({ data }) : prisma.taxRate.update({ where: { id }, data }));
}

const zoneDetails = { regions: { orderBy: { id: "asc" } } } as const;
export const listShippingZones = () => prisma.shippingZone.findMany({ include: zoneDetails, orderBy: [{ priority: "desc" }, { id: "asc" }] });
export function saveShippingZone(input: { id?: number | null; name: string; priority: number; isActive: boolean; regions: DestinationRule[] }) {
    const regions = input.regions.map(normalizeRule);
    if (!regions.length || regions.length > 100) invalidCatalogInput("Enter 1–100 destination rules.");
    const { id, priority, isActive } = input;
    const data = { name: requiredText(input.name, "Name", 120), priority, isActive };
    return save(() => id == null
        ? prisma.shippingZone.create({ data: { ...data, regions: { create: regions } }, include: zoneDetails })
        : prisma.shippingZone.update({ where: { id }, data: { ...data, regions: { deleteMany: {}, create: regions } }, include: zoneDetails }));
}

const methodDetails = { tiers: { orderBy: { minWeightG: "asc" } } } as const;
export const listShippingMethods = () => prisma.shippingMethod.findMany({ include: methodDetails, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
export function saveShippingMethod(input: { id?: number | null; shippingZoneId: number; name: string; type: ShippingMethodType;
    fee: string; minimumSpend?: string | null; taxClassId?: number | null; pickupStockLocationId?: number | null;
    pickupCountry?: string | null; pickupRegion?: string | null; pickupPostcode?: string | null;
    sortOrder: number; isActive: boolean; tiers: { minWeightG: number; maxWeightG?: number | null; fee: string }[];
}) {
    const { id, shippingZoneId, type, taxClassId, pickupStockLocationId, sortOrder, isActive } = input;
    const pickup = type === "PICKUP" ? normalizeDestination({ country: input.pickupCountry ?? "", region: input.pickupRegion, postcode: input.pickupPostcode }) : null;
    if (pickup && !pickupStockLocationId) invalidCatalogInput("Select a stock location for pickup.");
    const tiers = type === "WEIGHT" ? input.tiers.map((tier) => ({
        minWeightG: integer(tier.minWeightG, "Minimum weight")!,
        maxWeightG: integer(tier.maxWeightG, "Maximum weight"),
        fee: decimal(tier.fee, "Tier fee"),
    })).sort((a, b) => a.minWeightG - b.minWeightG) : [];
    if (type === "WEIGHT" && (!tiers.length || tiers.length > 50 || tiers.some((tier, i) =>
        (tier.maxWeightG !== null && tier.maxWeightG <= tier.minWeightG) ||
        (i > 0 && (tiers[i - 1].maxWeightG === null || tiers[i - 1].maxWeightG! > tier.minWeightG))))) {
        invalidCatalogInput("Enter up to 50 non-overlapping weight tiers. The upper weight is exclusive.");
    }
    const data = {
        shippingZoneId, name: requiredText(input.name, "Name", 120), type, taxClassId: taxClassId ?? null,
        pickupStockLocationId: pickup ? pickupStockLocationId : null, pickupCountry: pickup?.country ?? null,
        pickupRegion: pickup?.region || null, pickupPostcode: pickup?.postcode || null, sortOrder, isActive,
        fee: type === "FLAT" || pickup ? decimal(input.fee, "Shipping fee") : new Prisma.Decimal(0),
        minimumSpend: input.minimumSpend == null ? null : decimal(input.minimumSpend, "Minimum spend"),
    };
    return save(() => id == null
        ? prisma.shippingMethod.create({ data: { ...data, tiers: { create: tiers } }, include: methodDetails })
        : prisma.shippingMethod.update({ where: { id }, data: { ...data, tiers: { deleteMany: {}, create: tiers } }, include: methodDetails }));
}

const couponDetails = { products: { select: { productId: true } }, categories: { select: { categoryId: true } } } as const;
export const listCoupons = () => prisma.coupon.findMany({ include: couponDetails, orderBy: { code: "asc" } });
export const normalizeCouponCode = (code: string) => code.trim().toUpperCase();
function date(value: string | null | undefined) {
    if (value == null) return null;
    const parsed = new Date(value);
    if (!/Z$/.test(value) || !Number.isFinite(parsed.getTime())) invalidCatalogInput("Enter a valid UTC date and time.");
    return parsed;
}
export function saveCoupon(input: { id?: number | null; code: string; type: CouponType; value: string; minimumSpend?: string | null;
    startsAt?: string | null; endsAt?: string | null; usageLimit?: number | null; perCustomerLimit?: number | null;
    canCombine: boolean; isActive: boolean; productIds: number[]; categoryIds: number[];
}) {
    const { id, type, canCombine, isActive } = input;
    const code = normalizeCouponCode(input.code);
    if (!/^[A-Z0-9][A-Z0-9_-]{0,39}$/.test(code)) invalidCatalogInput("Enter a valid coupon code.");
    const value = type === "FREE_SHIPPING" ? new Prisma.Decimal(0) : decimal(input.value, "Coupon value");
    if (type !== "FREE_SHIPPING" && (value.lte(0) || (type === "PERCENTAGE" && value.gt(100)))) invalidCatalogInput("Enter a valid positive coupon value.");
    const startsAt = date(input.startsAt);
    const endsAt = date(input.endsAt);
    if (startsAt && endsAt && startsAt >= endsAt) invalidCatalogInput("The coupon must end after it starts.");
    const productIds = [...new Set(input.productIds)], categoryIds = [...new Set(input.categoryIds)];
    if (productIds.length > 100 || categoryIds.length > 100) invalidCatalogInput("Choose up to 100 products and 100 categories.");
    const products = productIds.map((productId) => ({ productId }));
    const categories = categoryIds.map((categoryId) => ({ categoryId }));
    const data = { code, type, value, startsAt, endsAt, canCombine, isActive,
        minimumSpend: input.minimumSpend == null ? null : decimal(input.minimumSpend, "Minimum spend"),
        usageLimit: integer(input.usageLimit, "Usage limit", 1), perCustomerLimit: integer(input.perCustomerLimit, "Customer limit", 1),
    };
    return save(() => id == null
        ? prisma.coupon.create({ data: { ...data, products: { create: products }, categories: { create: categories } }, include: couponDetails })
        : prisma.coupon.update({ where: { id }, data: { ...data, products: { deleteMany: {}, create: products },
            categories: { deleteMany: {}, create: categories } }, include: couponDetails }));
}

export async function pricingChoices() {
    const [taxClasses, stockLocations, categories] = await Promise.all([
        prisma.taxClass.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
        prisma.stockLocation.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
        prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    ]);
    return { taxClasses, stockLocations, categories };
}
