import { gql } from "@apollo/client";

export type CatalogImage = { id: number; url: string; altText: string | null };
export type MediaAsset = CatalogImage & {
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    width: number;
    height: number;
    tags: { name: string; slug: string }[];
    categoryImages: { id: number; name: string }[];
    brandLogos: { id: number; name: string }[];
    productImages: { id: number; name: string }[];
    variantImages: { id: number; name: string }[];
};

type CatalogEntry = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    isActive: boolean;
    seoTitle: string | null;
    metaDescription: string | null;
};

export type Category = CatalogEntry & {
    parentId: number | null;
    depth: number;
    sortOrder: number;
    effectiveActive: boolean;
    image: CatalogImage | null;
};
export type Brand = CatalogEntry & { logo: CatalogImage | null };
export type CursorPage<T> = { data: T[]; pageInfo: { hasNextPage: boolean; endCursor: number | null } };

const MEDIA_FIELDS = gql`
    fragment MediaAssetDetails on MediaAsset {
        id url altText originalFilename mimeType sizeBytes width height
        tags { name slug }
        categoryImages { id name }
        brandLogos { id name }
        productImages { id name }
        variantImages { id name }
    }
`;
const BRAND_FIELDS = gql`
    fragment BrandDetails on Brand {
        id name slug description isActive seoTitle metaDescription logo { id url altText }
    }
`;

export const MEDIA_ASSETS = gql`
    query MediaAssets($search: String!, $tag: String, $first: Int!, $after: Int) {
        mediaAssets(search: $search, tag: $tag, first: $first, after: $after) {
            data { ...MediaAssetDetails }
            pageInfo { hasNextPage endCursor }
        }
    }
    ${MEDIA_FIELDS}
`;
export const PICK_MEDIA = gql`
    query PickMedia($search: String!, $after: Int) {
        mediaAssets(search: $search, first: 24, after: $after) {
            data { id url altText originalFilename }
            pageInfo { hasNextPage endCursor }
        }
    }
`;
export const MEDIA_ASSET = gql`
    query MediaAsset($id: Int!) { mediaAsset(id: $id) { ...MediaAssetDetails } }
    ${MEDIA_FIELDS}
`;
export const UPLOAD_MEDIA = gql`
    mutation UploadMedia($file: Upload!, $input: MediaInput!) {
        uploadMediaAsset(file: $file, input: $input) { id url altText originalFilename }
    }
`;
export const UPDATE_MEDIA = gql`
    mutation UpdateMedia($id: Int!, $input: MediaInput!) {
        updateMediaAsset(id: $id, input: $input) { id }
    }
`;
export const DELETE_MEDIA = gql`mutation DeleteMedia($id: Int!) { deleteMediaAsset(id: $id) }`;

export const GET_CATEGORIES = gql`
    query CatalogCategories {
        catalogCategories {
            id parentId depth name slug description sortOrder isActive effectiveActive seoTitle metaDescription
            image { id url altText }
        }
    }
`;
export const GET_BRANDS = gql`
    query CatalogBrands($search: String!, $first: Int!, $after: Int) {
        catalogBrands(search: $search, first: $first, after: $after) {
            data { ...BrandDetails }
            pageInfo { hasNextPage endCursor }
        }
    }
    ${BRAND_FIELDS}
`;
export const GET_BRAND = gql`
    query CatalogBrand($id: Int!) { catalogBrand(id: $id) { ...BrandDetails } }
    ${BRAND_FIELDS}
`;
export const CREATE_CATEGORY = gql`mutation CreateCategory($input: CategoryInput!) { createCategory(input: $input) { id } }`;
export const UPDATE_CATEGORY = gql`mutation UpdateCategory($id: Int!, $input: CategoryInput!) { updateCategory(id: $id, input: $input) { id } }`;
export const DELETE_CATEGORY = gql`mutation DeleteCategory($id: Int!) { deleteCategory(id: $id) }`;
export const CREATE_BRAND = gql`mutation CreateBrand($input: BrandInput!) { createBrand(input: $input) { id } }`;
export const UPDATE_BRAND = gql`mutation UpdateBrand($id: Int!, $input: BrandInput!) { updateBrand(id: $id, input: $input) { id } }`;
export const DELETE_BRAND = gql`mutation DeleteBrand($id: Int!) { deleteBrand(id: $id) }`;
