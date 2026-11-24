const catalogSchema = `#graphql
    type CatalogImage {
        id: Int!
        url: String!
        altText: String
        width: Int!
        height: Int!
    }

    type MediaTag {
        name: String!
        slug: String!
    }

    type MediaReference {
        id: Int!
        name: String!
    }

    type MediaAsset {
        id: Int!
        url: String!
        originalFilename: String!
        mimeType: String!
        sizeBytes: Int!
        width: Int!
        height: Int!
        altText: String
        tags: [MediaTag!]!
        categoryImages: [MediaReference!]!
        brandLogos: [MediaReference!]!
        productImages: [MediaReference!]!
        variantImages: [MediaReference!]!
    }

    type MediaPage {
        data: [MediaAsset!]!
        pageInfo: PageInfo!
    }

    input MediaInput {
        altText: String
        tags: [String!]! = []
    }

    type Category {
        id: Int!
        parentId: Int
        depth: Int!
        name: String!
        slug: String!
        description: String
        image: CatalogImage
        sortOrder: Int!
        isActive: Boolean!
        effectiveActive: Boolean!
        seoTitle: String
        metaDescription: String
    }

    input CategoryInput {
        name: String!
        slug: String
        description: String
        parentId: Int
        imageMediaId: Int
        sortOrder: Int! = 0
        isActive: Boolean! = false
        seoTitle: String
        metaDescription: String
    }

    type Brand {
        id: Int!
        name: String!
        slug: String!
        description: String
        logo: CatalogImage
        isActive: Boolean!
        seoTitle: String
        metaDescription: String
    }

    type BrandPage {
        data: [Brand!]!
        pageInfo: PageInfo!
    }

    input BrandInput {
        name: String!
        slug: String
        description: String
        logoMediaId: Int
        isActive: Boolean! = false
        seoTitle: String
        metaDescription: String
    }

    extend type Query {
        mediaAssets(search: String! = "", tag: String, first: Int! = 20, after: Int): MediaPage!
        mediaAsset(id: Int!): MediaAsset
        catalogCategories: [Category!]!
        catalogBrands(search: String! = "", first: Int! = 20, after: Int): BrandPage!
        catalogBrand(id: Int!): Brand
        publicCategories: [Category!]!
        publicBrands(first: Int! = 20, after: Int): BrandPage!
    }

    extend type Mutation {
        uploadMediaAsset(file: Upload!, input: MediaInput!): MediaAsset!
        updateMediaAsset(id: Int!, input: MediaInput!): MediaAsset!
        deleteMediaAsset(id: Int!): Boolean!
        createCategory(input: CategoryInput!): Category!
        updateCategory(id: Int!, input: CategoryInput!): Category!
        deleteCategory(id: Int!): Boolean!
        createBrand(input: BrandInput!): Brand!
        updateBrand(id: Int!, input: BrandInput!): Brand!
        deleteBrand(id: Int!): Boolean!
    }
`;

export default catalogSchema;
