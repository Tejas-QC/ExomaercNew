import { resolvePricingCurrency } from "./pricingCurrencyService.js";
import { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { invalidCatalogInput } from "./catalogService.js";
import { getPricingSettings, matchDestination, normalizeCouponCode, normalizeDestination, specificity, type Destination } from "./pricingRulesService.js";

const zero = new Prisma.Decimal(0);
const round = (amount: Prisma.Decimal) => amount.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
const sum = (values: Prisma.Decimal[]) => values.reduce((total, amount) => total.add(amount), zero);
export type QuoteInput = {
    currency?: string | null;
    lines: { variantId?: number | null; sku?: string | null; quantity: number }[];
    destination: Destination;
    couponCodes: string[];
    shippingMethodId?: number | null;
};

export async function pricingQuote(input: QuoteInput, customerId?: number | null) {
    const destination = normalizeDestination(input.destination);
    if (input.lines.length < 1 || input.lines.length > 100) invalidCatalogInput("Enter 1–100 quote lines.");
    const keys = input.lines.map((line) => {
        const sku = line.sku?.trim().toUpperCase();
        if (Boolean(sku) === (line.variantId != null) || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 9999) {
            invalidCatalogInput("Enter a SKU or variant ID and a quantity from 1 to 9999.");
        }
        return sku ? { sku } : { id: line.variantId! };
    });
    const [settings, variants] = await Promise.all([
        getPricingSettings(),
        prisma.productVariant.findMany({
            where: { OR: keys, isActive: true, product: { status: "PUBLISHED", OR: [{ brandId: null }, { brand: { isActive: true } }] } },
            include: { product: { include: { categories: { select: { categoryId: true } } } } },
        }),
    ]);
    const variantsBySku = new Map(variants.map((variant) => [variant.sku, variant]));
    const variantsById = new Map(variants.map((variant) => [variant.id, variant]));
    const grouped = new Map<number, { variant: typeof variants[number]; quantity: number }>();
    input.lines.forEach(({ quantity }, index) => {
        const key = keys[index];
        const variant = key.sku ? variantsBySku.get(key.sku) : variantsById.get(key.id!);
        if (!variant) invalidCatalogInput(`Line ${index + 1} refers to a SKU that is unavailable.`);
        const combined = quantity + (grouped.get(variant.id)?.quantity ?? 0);
        if (combined > 9999) invalidCatalogInput("A SKU can contain up to 9999 units per quote.");
        grouped.set(variant.id, { variant, quantity: combined });
    });
    const lines = [...grouped.values()].sort((a, b) => a.variant.id - b.variant.id)
        .map(({ variant, quantity }) => ({ variant, quantity, amount: variant.price.mul(quantity), discount: zero }));
    const subtotal = sum(lines.map(({ amount }) => amount));

    const codes = input.couponCodes.map(normalizeCouponCode).filter(Boolean);
    if (codes.length > 2 || new Set(codes).size !== codes.length) invalidCatalogInput("Enter up to two different coupon codes.");
    const now = new Date();
    const coupons = codes.length ? await prisma.coupon.findMany({
        where: { code: { in: codes }, isActive: true },
        include: { products: { select: { productId: true } }, categories: { select: { categoryId: true } }, variants: { select: { variantId: true } }, customers: { select: { customerId: true } }, _count: { select: { redemptions: true } } },
    }) : [];
    if (coupons.length !== codes.length) invalidCatalogInput("One or more coupon codes are unavailable.");
    const shippingCoupon = coupons.find(({ type }) => type === "FREE_SHIPPING");
    if (coupons.length === 2 && (!shippingCoupon || coupons.filter(({ type }) => type === "FREE_SHIPPING").length !== 1 ||
        coupons.some(({ canCombine }) => !canCombine))) invalidCatalogInput("These coupons cannot be combined.");

    for (const coupon of coupons) {
        if (coupon.customers.length && !coupon.customers.some((entry) => entry.customerId === customerId)) {
            invalidCatalogInput(`Coupon ${coupon.code} is restricted to selected customers.`);
        }
        if ((coupon.startsAt && now < coupon.startsAt) || (coupon.endsAt && now >= coupon.endsAt) ||
            (coupon.usageLimit !== null && coupon._count.redemptions >= coupon.usageLimit)) invalidCatalogInput(`Coupon ${coupon.code} is unavailable.`);
        if (coupon.perCustomerLimit !== null) {
            if (!customerId) invalidCatalogInput(`Coupon ${coupon.code} requires a signed-in customer.`);
            const used = await prisma.couponRedemption.count({ where: { couponId: coupon.id, customerId } });
            if (used >= coupon.perCustomerLimit) invalidCatalogInput(`Coupon ${coupon.code} has reached its customer limit.`);
        }
        const eligible = lines.filter(({ variant: { id, product } }) => (!coupon.products.length && !coupon.categories.length && !coupon.variants.length) ||
            coupon.variants.some(({ variantId }) => variantId === id) ||
            coupon.products.some(({ productId }) => productId === product.id) ||
            coupon.categories.some(({ categoryId }) => product.categories.some((category) => category.categoryId === categoryId)));
        const eligibleSubtotal = sum(eligible.map(({ amount }) => amount));
        if (!eligible.length) invalidCatalogInput(`Coupon ${coupon.code} does not apply to any item in this basket.`);
        if (coupon.minimumSpend && eligibleSubtotal.lt(coupon.minimumSpend)) {
            invalidCatalogInput(`Coupon ${coupon.code} requires at least ${settings.currency} ${coupon.minimumSpend.toFixed(2)} in eligible items.`);
        }
        if (coupon.type === "FREE_SHIPPING" || eligibleSubtotal.isZero()) continue;
        const discount = round(Prisma.Decimal.min(eligibleSubtotal,
            coupon.type === "FIXED" ? coupon.value : eligibleSubtotal.mul(coupon.value).div(100)));
        let cumulative = zero;
        let allocated = zero;
        for (const line of eligible) {
            cumulative = cumulative.add(line.amount);
            const target = round(discount.mul(cumulative).div(eligibleSubtotal));
            line.discount = target.sub(allocated);
            allocated = target;
        }
    }
    const merchandiseDiscount = sum(lines.map(({ discount }) => discount));

    const zones = await prisma.shippingZone.findMany({
        where: { isActive: true, OR: [{ regions: { some: { country: destination.country } } }, { methods: { some: { type: "PICKUP", isActive: true } } }] },
        include: { regions: true, methods: { where: { isActive: true }, include: { tiers: true, pickupLocation: { select: { isActive: true } } } } },
    });
    const matched = zones.flatMap((zone) => {
        const regions = zone.regions.filter((rule) => matchDestination(rule, destination));
        return regions.length ? [{ zone, score: Math.max(...regions.map(specificity)) }] : [];
    }).sort((a, b) => b.score - a.score || b.zone.priority - a.zone.priority || a.zone.id - b.zone.id)[0]?.zone;
    const methods = [
        ...(matched?.methods.filter(({ type }) => type !== "PICKUP") ?? []),
        ...zones.flatMap(({ methods }) => methods.filter(({ type, pickupLocation }) => type === "PICKUP" && pickupLocation?.isActive)),
    ].sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    const weight = lines.reduce((total, { variant, quantity }) => total + (variant.weightG ?? 0) * quantity, 0);
    const missingWeight = lines.some(({ variant }) => variant.weightG == null);
    const options = methods.flatMap((method) => {
        if (method.minimumSpend && subtotal.sub(merchandiseDiscount).lt(method.minimumSpend)) return [];
        const tier = method.type === "WEIGHT" && !missingWeight ? method.tiers.find(({ minWeightG, maxWeightG }) =>
            weight >= minWeightG && (maxWeightG === null || weight < maxWeightG)) : undefined;
        if (method.type === "WEIGHT" && !tier) return [];
        const fee = tier?.fee ?? method.fee;
        const discount = shippingCoupon && method.type !== "PICKUP" ? fee : zero;
        return [{ method, fee, discount }];
    });
    if (!options.length) invalidCatalogInput("No shipping or pickup methods are available for this destination and basket.");
    const selected = input.shippingMethodId == null ? options[0] : options.find(({ method }) => method.id === input.shippingMethodId);
    if (!selected) invalidCatalogInput("The selected delivery method is unavailable for this quote.");
    const taxDestination = selected.method.type === "PICKUP" ? normalizeDestination({
        country: selected.method.pickupCountry!, region: selected.method.pickupRegion, postcode: selected.method.pickupPostcode,
    }) : destination;
    const rates = await prisma.taxRate.findMany({
        where: { isActive: true, country: taxDestination.country, taxClass: { isActive: true } },
        orderBy: [{ priority: "desc" }, { id: "asc" }],
    });
    const matchingRates = rates.filter((rate) => matchDestination(rate, taxDestination)).sort((a, b) => specificity(b) - specificity(a));
    const { currency, round: roundCurrency, convert, format: money } = await resolvePricingCurrency(settings.currency, input.currency);
    const breakdown = new Map<number, { name: string; rate: string; amount: Prisma.Decimal }>();
    function priceWithTax(amount: Prisma.Decimal, taxClassId: number | null) {
        const rate = matchingRates.find((candidate) => candidate.taxClassId === taxClassId);
        if (!rate) return { net: amount, tax: zero, total: amount };
        const tax = roundCurrency(amount.mul(rate.percentage).div(settings.pricesIncludeTax ? rate.percentage.add(100) : 100));
        breakdown.set(rate.id, { name: rate.name, rate: rate.percentage.toString(), amount: (breakdown.get(rate.id)?.amount ?? zero).add(tax) });
        return settings.pricesIncludeTax ? { net: amount.sub(tax), tax, total: amount } : { net: amount, tax, total: amount.add(tax) };
    }
    const calculated = lines.map(({ variant, quantity, discount: baseDiscount }) => {
        const unitPrice = convert(variant.price);
        const amount = unitPrice.mul(quantity);
        const discount = Prisma.Decimal.min(amount, convert(baseDiscount));
        return { variant, quantity, unitPrice, amount, discount, ...priceWithTax(amount.sub(discount), variant.product.taxClassId) };
    });
    const shippingFee = convert(selected.fee);
    const shippingDiscount = convert(selected.discount);
    const shipping = priceWithTax(shippingFee.sub(shippingDiscount), selected.method.taxClassId);
    return {
        currency, pricesIncludeTax: settings.pricesIncludeTax, subtotal: money(sum(calculated.map(({ amount }) => amount))),
        merchandiseDiscount: money(sum(calculated.map(({ discount }) => discount))), shippingFee: money(shippingFee),
        shippingDiscount: money(shippingDiscount), tax: money(sum([...calculated.map(({ tax }) => tax), shipping.tax])),
        grandTotal: money(sum([...calculated.map(({ total }) => total), shipping.total])),
        shippingMethodId: selected.method.id, couponCodes: codes,
        shippingOptions: options.map(({ method, fee, discount }) => ({ id: method.id, name: method.name, type: method.type,
            fee: money(convert(fee)), discount: money(convert(discount)) })),
        lines: calculated.map(({ variant, quantity, unitPrice, amount, discount, net, tax, total }) => ({
            sku: variant.sku, name: variant.product.name, quantity, unitPrice: money(unitPrice), subtotal: money(amount),
            discount: money(discount), net: money(net), tax: money(tax), total: money(total),
        })),
        taxBreakdown: [...breakdown.values()].map(({ name, rate, amount }) => ({ name, rate, amount: money(amount) })),
    };
}
