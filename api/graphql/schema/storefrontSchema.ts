export default `#graphql
  enum StoreSort { NEWEST NAME_ASC NAME_DESC }
  enum StoreStockStatus { IN_STOCK OUT_OF_STOCK BACKORDER }
  enum StoreCartChangeMode { SET ADD }
  type StoreCollection {
    name: String!
    slug: String!
    description: String
    seoTitle: String
    metaDescription: String
  }
  type StoreCollections {
    categories: [StoreCollection!]!
    brands: [StoreCollection!]!
  }
  type StoreProductCard {
    id: Int!
    name: String!
    slug: String!
    brandName: String
    simpleVariantId: Int
    simpleQuantityLimit: Int
    image: CatalogImage
    minPrice: String!
    maxPrice: String!
    stockStatus: StoreStockStatus!
  }
  type StoreCatalogue {
    currency: String!
    total: Int!
    pageSize: Int!
    products: [StoreProductCard!]!
  }
  type StoreCartLine {
    variantId: Int!
    name: String
    slug: String
    sku: String
    image: CatalogImage
    quantity: Int!
    availableQuantity: Int!
    purchasable: Boolean!
    backorder: Boolean!
    unitPrice: String
    total: String
  }
  type StoreCart {
    currency: String!
    lines: [StoreCartLine!]!
    subtotal: String!
  }
  extend type Query {
    storefrontCollections: StoreCollections!
    storefrontCatalogue(search: String, category: String, brand: String, sort: StoreSort, page: Int, currency: String): StoreCatalogue!
    storeCart(currency: String): StoreCart!
  }
  extend type Mutation {
    syncStoreCart(currency: String): StoreCart!
    updateStoreCart(variantId: Int!, quantity: Int!, mode: StoreCartChangeMode!, currency: String): StoreCart!
  }
`;
