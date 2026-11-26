import type { StoreImage } from "../../lib/storefront";
import { gql } from "@apollo/client";

const cartFields = `currency subtotal lines {
  variantId name slug sku quantity availableQuantity purchasable backorder unitPrice total image { url altText }
}`;

export const CART = gql`query StoreCart($currency: String) { storeCart(currency: $currency) { ${cartFields} } }`;
export const SYNC_CART = gql`mutation SyncStoreCart { syncStoreCart { ${cartFields} } }`;
export const UPDATE_CART = gql`mutation UpdateStoreCart($variantId: Int!, $quantity: Int!, $mode: StoreCartChangeMode!, $currency: String) {
  updateStoreCart(variantId: $variantId, quantity: $quantity, mode: $mode, currency: $currency) { ${cartFields} }
}`;

export type Cart = {
  currency: string; subtotal: string;
  lines: {
    variantId: number; name: string | null; slug: string | null; sku: string | null; quantity: number;
    image: StoreImage | null; availableQuantity: number; purchasable: boolean; backorder: boolean; unitPrice: string | null; total: string | null;
  }[];
};
