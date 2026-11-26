const productSchema = `#graphql
    enum ProductType { SIMPLE VARIABLE }
    enum ProductStatus { DRAFT PUBLISHED ARCHIVED }

    type AttributeValue {
        id: Int!
        label: String!
        slug: String!
        sortOrder: Int!
    }

    type Attribute {
        id: Int!
        name: String!
        slug: String!
        sortOrder: Int!
        values: [AttributeValue!]!
    }

    input AttributeValueInput {
        id: Int
        label: String!
        slug: String
        sortOrder: Int! = 0
    }

    input AttributeInput {
        name: String!
        slug: String
        sortOrder: Int! = 0
        values: [AttributeValueInput!]! = []
    }

    type TaxClass {
        id: Int!
        name: String!
        slug: String!
        isActive: Boolean!
    }

    input ProductVariantInput {
        id: Int
        sku: String!
        barcode: String
        price: String!
        cost: String
        weightG: Int
        lengthMm: Int
        widthMm: Int
        heightMm: Int
        isActive: Boolean! = true
        optionValueIds: [Int!]! = []
        mediaIds: [Int!]! = []
    }

    input ProductInput {
        name: String!
        slug: String
        type: ProductType!
        status: ProductStatus! = DRAFT
        brandId: Int
        taxClassId: Int
        shortDescription: String
        description: String
        seoTitle: String
        metaDescription: String
        categoryIds: [Int!]! = []
        attributeValueIds: [Int!]! = []
        mediaIds: [Int!]! = []
        variants: [ProductVariantInput!]! = []
    }

    type SavedCatalogRecord { id: Int! }

    type ProductVariant {
        id: Int!
        sku: String!
        barcode: String
        price: String!
        cost: String
        weightG: Int
        lengthMm: Int
        widthMm: Int
        heightMm: Int
        isActive: Boolean!
        optionValueIds: [Int!]!
        images: [CatalogImage!]!
    }

    type Product {
        id: Int!
        name: String!
        slug: String!
        type: ProductType!
        status: ProductStatus!
        brandId: Int
        taxClassId: Int
        shortDescription: String
        description: String
        seoTitle: String
        metaDescription: String
        categoryIds: [Int!]!
        attributeValueIds: [Int!]!
        images: [CatalogImage!]!
        variants: [ProductVariant!]!
    }

    enum ProductStockStatus { IN_STOCK LOW OUT BACKORDER }

    type ProductListItem {
        stockStatus: ProductStockStatus!
        sellableQuantity: Int!
        id: Int!
        name: String!
        slug: String!
        type: ProductType!
        status: ProductStatus!
        brand: Brand
        images: [CatalogImage!]!
        variantCount: Int!
        sku: String
        variantSkus: [String!]!
        currency: String!
        minPrice: String
        maxPrice: String
        categories: [MediaReference!]!
        updatedAt: String!
    }

    type ProductPage {
        data: [ProductListItem!]!
        pageInfo: PageInfo!
    }

    type PublicProductOption {
        attribute: String!
        value: String!
    }

    type PublicProductVariant {
        stockPolicy: VariantStockPolicy!
        availableQuantity: Int!
        id: Int!
        sku: String!
        price: String!
        options: [PublicProductOption!]!
        images: [CatalogImage!]!
    }

    type PublicProduct {
        currency: String!
        id: Int!
        name: String!
        slug: String!
        shortDescription: String
        description: String
        seoTitle: String
        metaDescription: String
        images: [CatalogImage!]!
        variants: [PublicProductVariant!]!
    }

    type ProductCsvPage { csv: String!, nextCursor: Int }
    type ProductCsvIssue { line: Int!, field: String!, message: String! }
    type ProductCsvImportResult { imported: Int!, issues: [ProductCsvIssue!]! }

    extend type Query {
        exportProductCsv(after: Int): ProductCsvPage!

        catalogAttributes: [Attribute!]!
        taxClasses: [TaxClass!]!
        catalogProductBrands: [Brand!]!
        catalogProductCategories: [Category!]!
        catalogProducts(currency: String, search: String! = "", status: ProductStatus, brandId: Int, categoryId: Int, first: Int! = 20, after: Int): ProductPage!
        catalogProduct(id: Int!): Product
        publicProduct(slug: String!, currency: String): PublicProduct
    }

    extend type Mutation {
        importProductCsv(csv: String!): ProductCsvImportResult!

        createAttribute(input: AttributeInput!): SavedCatalogRecord!
        updateAttribute(id: Int!, input: AttributeInput!): SavedCatalogRecord!
        deleteAttribute(id: Int!): Boolean!
        createProduct(input: ProductInput!): SavedCatalogRecord!
        updateProduct(id: Int!, input: ProductInput!): SavedCatalogRecord!
        deleteProduct(id: Int!): Boolean!
        updateProductStatuses(ids: [Int!]!, status: ProductStatus!): Int!
        deleteProducts(ids: [Int!]!): Int!
    }
`;

export default productSchema;
