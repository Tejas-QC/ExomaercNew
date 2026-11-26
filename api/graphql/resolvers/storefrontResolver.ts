import { getStoreCart, updateStoreCart, type CartContext } from "../../services/storeCartService.js";
import { storefrontCatalogue, storefrontCollections } from "../../services/storefrontService.js";

export default {
    Query: {
        storefrontCollections,
        storefrontCatalogue: (_: unknown, args: Parameters<typeof storefrontCatalogue>[0]) => storefrontCatalogue(args),
        storeCart: (_: unknown, { currency }: { currency?: string }, context: CartContext) => getStoreCart(context, currency),
    },
    Mutation: {
        syncStoreCart: (_: unknown, { currency }: { currency?: string }, context: CartContext) => updateStoreCart(context, currency),
        updateStoreCart: (_: unknown, { currency, ...change }: { currency?: string; variantId: number; quantity: number; mode: "SET" | "ADD" }, context: CartContext) =>
            updateStoreCart(context, currency, change),
    },
};
