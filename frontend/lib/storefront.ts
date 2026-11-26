import { cookies } from "next/headers";

export type StoreImage = { url: string; altText: string | null };
export type Collection = { slug: string; name: string; description: string | null; seoTitle: string | null; metaDescription: string | null };
export type Variant = { id: number; sku: string; price: string; availableQuantity: number; stockPolicy: string;
  options: { attribute: string; value: string }[]; images: StoreImage[] };
export type StoreProduct = { name: string; slug: string; description: string | null; shortDescription: string | null;
  seoTitle: string | null; metaDescription: string | null; currency: string; images: StoreImage[]; variants: Variant[] };
export type Card = { id: number; name: string; slug: string; brandName: string | null; image: StoreImage | null;
  minPrice: string; maxPrice: string; stockStatus: string };
export type Catalogue = { currency: string; total: number; pageSize: number; products: Card[] };

export async function storeQuery<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const endpoint = process.env.GRAPHQL_ENDPOINT;
  if (!endpoint) throw new Error("The store API is not configured.");
  const response = await fetch(endpoint, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }), cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok || payload.errors?.length || !payload.data) throw new Error(payload.errors?.[0]?.message ?? "The store API is unavailable.");
  return payload.data as T;
}

export async function storePriceQuery<T>(query: string, variables: Record<string, unknown>) {
  const currency = (await cookies()).get("storeDisplayCurrency")?.value;
  if (currency && /^[A-Z]{3}$/.test(currency)) {
    try {
      return await storeQuery<T>(query, { ...variables, currency });
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "Choose an enabled currency.") throw error;
    }
  }
  return storeQuery<T>(query, variables);
}

export const collectionsQuery = `query StoreCollections {
  storefrontCollections {
    categories { slug name description seoTitle metaDescription }
    brands { slug name description seoTitle metaDescription }
  }
}`;

export function getCollections() {
  return storeQuery<{ storefrontCollections: { categories: Collection[]; brands: Collection[] } }>(collectionsQuery);
}

export function getProduct(slug: string) {
  return storePriceQuery<{ publicProduct: StoreProduct | null }>(`query StoreProduct($slug: String!, $currency: String) {
    publicProduct(slug: $slug, currency: $currency) {
      name slug shortDescription description seoTitle metaDescription currency
      images { url altText }
      variants { id sku price availableQuantity stockPolicy options { attribute value } images { url altText } }
    }
  }`, { slug });
}
