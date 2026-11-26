import { gql } from "@apollo/client";

const TAX_FIELDS = "id name taxClassId percentage country region postcodePrefix priority isActive";
const ZONE_FIELDS = "id name priority isActive regions { country region postcodePrefix }";
const METHOD_FIELDS = "id name shippingZoneId type fee minimumSpend taxClassId pickupStockLocationId pickupCountry pickupRegion pickupPostcode sortOrder isActive tiers { minWeightG maxWeightG fee }";
const COUPON_FIELDS = "id code type value minimumSpend startsAt endsAt usageLimit perCustomerLimit isActive canCombine productIds categoryIds variantIds customerIds";

export const PRICING_SETTINGS = gql`query PricingSettings { pricingSettings { currency pricesIncludeTax } }`;
export const SAVE_SETTINGS = gql`mutation SavePricingSettings($value: Boolean!) { savePricingSettings(pricesIncludeTax: $value) { currency pricesIncludeTax } }`;
export const PRICING_CHOICES = gql`query PricingChoices {
    pricingChoices { taxClasses { id name } stockLocations { id name } categories { id name } }
}`;
export const TAX_RATES = gql`query PricingTaxRates { pricingTaxRates { ${TAX_FIELDS} } }`;
export const SAVE_TAX = gql`mutation SavePricingTaxRate($input: PricingTaxRateInput!) { savePricingTaxRate(input: $input) { id } }`;
export const SHIPPING_ZONES = gql`query PricingShippingZones { pricingShippingZones { ${ZONE_FIELDS} } }`;
export const SAVE_ZONE = gql`mutation SavePricingShippingZone($input: PricingZoneInput!) { savePricingShippingZone(input: $input) { id } }`;
export const SHIPPING_METHODS = gql`query PricingShippingMethods { pricingShippingMethods { ${METHOD_FIELDS} } }`;
export const SAVE_METHOD = gql`mutation SavePricingShippingMethod($input: PricingShippingMethodInput!) { savePricingShippingMethod(input: $input) { id } }`;
export const COUPONS = gql`query PricingCoupons { pricingCoupons { ${COUPON_FIELDS} } }`;
export const SAVE_COUPON = gql`mutation SavePricingCoupon($input: PricingCouponInput!) { savePricingCoupon(input: $input) { id } }`;
export const PREVIEW_QUOTE = gql`
    mutation PreviewPricingQuote($input: PricingQuoteInput!, $customerId: Int) {
        previewPricingQuote(input: $input, customerId: $customerId) {
            currency pricesIncludeTax subtotal merchandiseDiscount shippingFee shippingDiscount tax grandTotal shippingMethodId couponCodes
            shippingOptions { id name type fee discount }
            lines { sku name quantity unitPrice subtotal discount net tax total }
            taxBreakdown { name rate amount }
        }
    }
`;

export const PRICING_CURRENCIES = gql`query PricingCurrencies { pricingCurrencies { code } }`;
export const MANAGED_CURRENCIES = gql`query ManagedPricingCurrencies { managedPricingCurrencies { id code rate isActive } }`;
export const SAVE_CURRENCY = gql`mutation SavePricingCurrency($input: PricingCurrencyInput!) { savePricingCurrency(input: $input) { id } }`;
export const MANAGED_TAX_CLASSES = gql`query ManagedTaxClasses { managedTaxClasses { id name slug description isActive } }`;
export const SAVE_TAX_CLASS = gql`mutation SaveManagedTaxClass($input: ManagedTaxClassInput!) { saveManagedTaxClass(input: $input) { id } }`;
