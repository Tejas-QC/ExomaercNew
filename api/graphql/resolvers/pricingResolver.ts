import type { Prisma } from "../../generated/prisma/client.js";
import { checkPermission } from "../../middleware/permissionMiddleware.js";
import { pricingQuote, type QuoteInput } from "../../services/pricingQuoteService.js";
import { getPricingSettings, listCoupons, listShippingMethods, listShippingZones, listTaxRates, pricingChoices, saveCoupon,
    savePricingSettings, saveShippingMethod, saveShippingZone, saveTaxRate } from "../../services/pricingRulesService.js";

const toMoney = (value: Prisma.Decimal | null) => value?.toFixed(2) ?? null;
type MoneyFields = { fee: Prisma.Decimal; minimumSpend: Prisma.Decimal | null };

export default {
    types: {
        PricingTaxRate: { percentage: ({ percentage }: { percentage: Prisma.Decimal }) => percentage.toString() },
        PricingShippingMethod: {
            fee: ({ fee }: MoneyFields) => toMoney(fee),
            minimumSpend: ({ minimumSpend }: MoneyFields) => toMoney(minimumSpend),
        },
        PricingWeightTier: { fee: ({ fee }: MoneyFields) => toMoney(fee) },
        PricingCoupon: {
            value: ({ value }: { value: Prisma.Decimal }) => toMoney(value),
            minimumSpend: ({ minimumSpend }: MoneyFields) => toMoney(minimumSpend),
            startsAt: ({ startsAt }: { startsAt: Date | null }) => startsAt?.toISOString() ?? null,
            endsAt: ({ endsAt }: { endsAt: Date | null }) => endsAt?.toISOString() ?? null,
            productIds: ({ products }: { products: { productId: number }[] }) => products.map(({ productId }) => productId),
            categoryIds: ({ categories }: { categories: { categoryId: number }[] }) => categories.map(({ categoryId }) => categoryId),
        },
    },
    Query: {
        pricingSettings: checkPermission("list-taxes", "edit-taxes", "preview-pricing")(getPricingSettings),
        pricingChoices: checkPermission("list-taxes", "list-shipping", "list-coupons", "edit-taxes", "edit-shipping", "edit-coupons")(pricingChoices),
        pricingTaxRates: checkPermission("list-taxes")(listTaxRates),
        pricingShippingZones: checkPermission("list-shipping")(listShippingZones),
        pricingShippingMethods: checkPermission("list-shipping")(listShippingMethods),
        pricingCoupons: checkPermission("list-coupons")(listCoupons),
    },
    Mutation: {
        savePricingSettings: checkPermission("edit-taxes")((_: unknown, { pricesIncludeTax }: { pricesIncludeTax: boolean }) =>
            savePricingSettings(pricesIncludeTax)),
        savePricingTaxRate: checkPermission("edit-taxes")((_: unknown, { input }: { input: Parameters<typeof saveTaxRate>[0] }) => saveTaxRate(input)),
        savePricingShippingZone: checkPermission("edit-shipping")((_: unknown, { input }: { input: Parameters<typeof saveShippingZone>[0] }) => saveShippingZone(input)),
        savePricingShippingMethod: checkPermission("edit-shipping")((_: unknown, { input }: { input: Parameters<typeof saveShippingMethod>[0] }) => saveShippingMethod(input)),
        savePricingCoupon: checkPermission("edit-coupons")((_: unknown, { input }: { input: Parameters<typeof saveCoupon>[0] }) => saveCoupon(input)),
        previewPricingQuote: checkPermission("preview-pricing")((_: unknown, { input, customerId }: { input: QuoteInput; customerId?: number | null }) =>
            pricingQuote(input, customerId)),
    },
};
