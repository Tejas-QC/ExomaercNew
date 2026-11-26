import { gql } from "@apollo/client";
import type { CatalogImage } from "@/graphql/catalog/catalogOperations";

export type Status = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type Kind = "SIMPLE" | "VARIABLE";
export type AttributeValue = { id?: number; label: string; slug: string; sortOrder: number };
export type Attribute = { id: number; name: string; slug: string; sortOrder: number; values: AttributeValue[] };
export type Variant = {
    id?: number; sku: string; barcode: string | null; price: string; cost: string | null; isActive: boolean;
    weightG: number | null; lengthMm: number | null; widthMm: number | null; heightMm: number | null;
    optionValueIds: number[]; images: CatalogImage[];
};
export type Product = {
    id: number; name: string; slug: string; type: Kind; status: Status; brandId: number | null; taxClassId: number | null;
    shortDescription: string | null; description: string | null; seoTitle: string | null; metaDescription: string | null;
    categoryIds: number[]; attributeValueIds: number[]; images: CatalogImage[]; variants: Variant[];
};
export type ProductRow = Pick<Product, "id" | "name" | "slug" | "type" | "status" | "images"> & {
    variantSkus: string[]; minPrice: string | null; maxPrice: string | null; updatedAt: string;
    currency: string;
    stockStatus: "IN_STOCK" | "LOW" | "OUT" | "BACKORDER";
    sellableQuantity: number;
    variantCount: number;
};
export type ProductChoices = {
    catalogAttributes: Attribute[];
    catalogProductBrands: { id: number; name: string; isActive: boolean }[];
    catalogProductCategories: { id: number; name: string; depth: number; effectiveActive: boolean }[];
    taxClasses: { id: number; name: string; isActive: boolean }[];
};

export const GET_ATTRIBUTES = gql`query CatalogAttributes { catalogAttributes { id name slug sortOrder values { id label slug sortOrder } } }`;
export const GET_PRODUCT_CHOICES = gql`
  query ProductChoices {
    catalogAttributes { id name slug sortOrder values { id label slug sortOrder } }
    catalogProductBrands { id name isActive }
    catalogProductCategories { id name depth effectiveActive }
    taxClasses { id name isActive }
  }
`;
export const GET_PRODUCT = gql`
  query CatalogProduct($id: Int!) {
    catalogProduct(id: $id) {
      id name slug type status brandId taxClassId shortDescription description seoTitle metaDescription
      categoryIds attributeValueIds images { id url altText }
      variants { id sku barcode price cost weightG lengthMm widthMm heightMm isActive optionValueIds images { id url altText } }
    }
  }
`;
export const GET_PRODUCTS = gql`
  query CatalogProducts($currency: String, $search: String!, $status: ProductStatus, $brandId: Int, $categoryId: Int, $first: Int!, $after: Int) {
    catalogProducts(currency: $currency, search: $search, status: $status, brandId: $brandId, categoryId: $categoryId, first: $first, after: $after) {
      data { id name slug type status stockStatus sellableQuantity variantSkus currency minPrice maxPrice updatedAt variantCount images { id url altText } }
      pageInfo { hasNextPage endCursor }
    }
  }
`;
export const CREATE_PRODUCT = gql`mutation CreateProduct($input: ProductInput!) { createProduct(input: $input) { id } }`;
export const UPDATE_PRODUCT = gql`mutation UpdateProduct($id: Int!, $input: ProductInput!) { updateProduct(id: $id, input: $input) { id } }`;
export const DELETE_PRODUCT = gql`mutation DeleteProduct($id: Int!) { deleteProduct(id: $id) }`;
export const UPDATE_PRODUCT_STATUSES = gql`
    mutation UpdateProductStatuses($ids: [Int!]!, $status: ProductStatus!) { updateProductStatuses(ids: $ids, status: $status) }
`;
export const DELETE_PRODUCTS = gql`mutation DeleteProducts($ids: [Int!]!) { deleteProducts(ids: $ids) }`;
export const CREATE_ATTRIBUTE = gql`mutation CreateAttribute($input: AttributeInput!) { createAttribute(input: $input) { id } }`;
export const UPDATE_ATTRIBUTE = gql`mutation UpdateAttribute($id: Int!, $input: AttributeInput!) { updateAttribute(id: $id, input: $input) { id } }`;
export const DELETE_ATTRIBUTE = gql`mutation DeleteAttribute($id: Int!) { deleteAttribute(id: $id) }`;

export const EXPORT_PRODUCT_CSV = gql`
  query ExportProductCsv($after: Int) { exportProductCsv(after: $after) { csv nextCursor } }
`;
export const IMPORT_PRODUCT_CSV = gql`
  mutation ImportProductCsv($csv: String!) {
    importProductCsv(csv: $csv) { imported issues { line field message } }
  }
`;
