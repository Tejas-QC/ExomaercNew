export default `#graphql
    enum PricingShippingType { FLAT FREE WEIGHT PICKUP }
    enum PricingCouponType { PERCENTAGE FIXED FREE_SHIPPING }
    type GeographyPlace { code: String! name: String! }
    type PricingCurrency { id: Int! code: String! rate: String! isActive: Boolean! }
    type ManagedTaxClass { id: Int! name: String! slug: String! description: String isActive: Boolean! }
    input PricingCurrencyInput { id: Int code: String! rate: String! isActive: Boolean! }
    input ManagedTaxClassInput { id: Int name: String! slug: String! description: String isActive: Boolean! }
    type PricingSettings { currency: String! pricesIncludeTax: Boolean! }
    type PricingChoice { id: Int! name: String! }
    type PricingChoices { taxClasses: [PricingChoice!]! stockLocations: [PricingChoice!]! categories: [PricingChoice!]! }
    type PricingTaxRate {
        id: Int! taxClassId: Int! name: String! percentage: String! country: String! region: String!
        postcodePrefix: String! priority: Int! isActive: Boolean!
    }
    type PricingZoneRegion { country: String! region: String! postcodePrefix: String! }
    type PricingShippingZone { id: Int! name: String! priority: Int! isActive: Boolean! regions: [PricingZoneRegion!]! }
    type PricingWeightTier { minWeightG: Int! maxWeightG: Int fee: String! }
    type PricingShippingMethod {
        id: Int! shippingZoneId: Int! name: String! type: PricingShippingType! fee: String! minimumSpend: String
        taxClassId: Int pickupStockLocationId: Int pickupCountry: String pickupRegion: String pickupPostcode: String
        sortOrder: Int! isActive: Boolean! tiers: [PricingWeightTier!]!
    }
    enum PricingOptionKind { CUSTOMER PRODUCT VARIANT }
    type PricingOption { id: Int! name: String! }
    type PricingCoupon {
        id: Int! code: String! type: PricingCouponType! value: String! minimumSpend: String startsAt: String endsAt: String
        usageLimit: Int perCustomerLimit: Int canCombine: Boolean! isActive: Boolean! productIds: [Int!]! categoryIds: [Int!]! variantIds: [Int!]! customerIds: [Int!]!
    }
    input PricingTaxRateInput {
        id: Int taxClassId: Int! name: String! percentage: String! country: String! region: String
        postcodePrefix: String priority: Int! = 0 isActive: Boolean! = true
    }
    input PricingRegionInput { country: String! region: String postcodePrefix: String }
    input PricingZoneInput { id: Int name: String! priority: Int! = 0 isActive: Boolean! = true regions: [PricingRegionInput!]! }
    input PricingTierInput { minWeightG: Int! maxWeightG: Int fee: String! }
    input PricingShippingMethodInput {
        id: Int shippingZoneId: Int! name: String! type: PricingShippingType! fee: String! = "0" minimumSpend: String
        taxClassId: Int pickupStockLocationId: Int pickupCountry: String pickupRegion: String pickupPostcode: String
        sortOrder: Int! = 0 isActive: Boolean! = true tiers: [PricingTierInput!]! = []
    }
    input PricingCouponInput {
        id: Int code: String! type: PricingCouponType! value: String! = "0" minimumSpend: String startsAt: String endsAt: String
        usageLimit: Int perCustomerLimit: Int canCombine: Boolean! = false isActive: Boolean! = true
        productIds: [Int!]! = [] categoryIds: [Int!]! = [] variantIds: [Int!] customerIds: [Int!]
    }
    input PricingDestinationInput { country: String! region: String postcode: String }
    input PricingQuoteItemInput { variantId: Int sku: String quantity: Int! }
    input PricingQuoteInput {
        currency: String
        lines: [PricingQuoteItemInput!]! destination: PricingDestinationInput!
        couponCodes: [String!]! = [] shippingMethodId: Int
    }
    type PricingQuoteLine { sku: String! name: String! quantity: Int! unitPrice: String! subtotal: String! discount: String!
        net: String! tax: String! total: String! }
    type PricingQuoteOption { id: Int! name: String! type: PricingShippingType! fee: String! discount: String! }
    type PricingQuoteTax { name: String! rate: String! amount: String! }
    type PricingQuote {
        currency: String! pricesIncludeTax: Boolean! subtotal: String! merchandiseDiscount: String!
        shippingFee: String! shippingDiscount: String! tax: String! grandTotal: String!
        shippingMethodId: Int! couponCodes: [String!]! shippingOptions: [PricingQuoteOption!]!
        lines: [PricingQuoteLine!]! taxBreakdown: [PricingQuoteTax!]!
    }
    extend type Query {
        geographyCountries: [GeographyPlace!]!
        geographyRegions(country: String!): [GeographyPlace!]!
        pricingCurrencies: [PricingCurrency!]!
        managedPricingCurrencies: [PricingCurrency!]!
        managedTaxClasses: [ManagedTaxClass!]!
        pricingSettings: PricingSettings!
        pricingOptions(kind: PricingOptionKind!, search: String! = "", selected: [Int!]! = []): [PricingOption!]!
        pricingChoices: PricingChoices!
        pricingTaxRates: [PricingTaxRate!]!
        pricingShippingZones: [PricingShippingZone!]!
        pricingShippingMethods: [PricingShippingMethod!]!
        pricingCoupons: [PricingCoupon!]!
    }
    extend type Mutation {
        savePricingCurrency(input: PricingCurrencyInput!): PricingCurrency!
        saveManagedTaxClass(input: ManagedTaxClassInput!): ManagedTaxClass!
        savePricingSettings(pricesIncludeTax: Boolean!): PricingSettings!
        savePricingTaxRate(input: PricingTaxRateInput!): PricingTaxRate!
        savePricingShippingZone(input: PricingZoneInput!): PricingShippingZone!
        savePricingShippingMethod(input: PricingShippingMethodInput!): PricingShippingMethod!
        savePricingCoupon(input: PricingCouponInput!): PricingCoupon!
        previewPricingQuote(input: PricingQuoteInput!, customerId: Int): PricingQuote!
    }
`;
