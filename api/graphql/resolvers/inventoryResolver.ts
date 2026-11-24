import { checkPermission } from "../../middleware/permissionMiddleware.js";
import { adjustStock, deleteStockLocation, getVariantStock, setVariantStockPolicy, listStock, listStockHistory, listStockLocations, saveStockLocation,
    setLowStockThreshold, transferStock } from "../../services/inventoryService.js";

type AdminContext = { admin: { id: number } };

export default {
    Query: {
        variantStock: checkPermission("list-inventory", "adjust-inventory")((_: unknown, { variantId }: { variantId: number }) => getVariantStock(variantId)),
        stockLocations: checkPermission("list-inventory", "list-stock-history", "manage-stock-locations")(listStockLocations),
        inventoryStock: checkPermission("list-inventory")((_: unknown, args: Parameters<typeof listStock>[0]) => listStock(args)),
        inventoryHistory: checkPermission("list-stock-history")((_: unknown, args: Parameters<typeof listStockHistory>[0]) => listStockHistory(args)),
    },
    Mutation: {
        setVariantStockPolicy: checkPermission("adjust-inventory")((_: unknown, { variantId, policy }:
            { variantId: number; policy: Parameters<typeof setVariantStockPolicy>[1] }) => setVariantStockPolicy(variantId, policy)),
        deleteStockLocation: checkPermission("manage-stock-locations")((_: unknown, { id }: { id: number }) => deleteStockLocation(id)),
        saveStockLocation: checkPermission("manage-stock-locations")((_: unknown, { input }: { input: Parameters<typeof saveStockLocation>[0] }) =>
            saveStockLocation(input)),
        adjustStock: checkPermission("adjust-inventory")((_: unknown, { input }: { input: Parameters<typeof adjustStock>[0] }, { admin }: AdminContext) =>
            adjustStock(input, admin.id)),
        transferStock: checkPermission("transfer-inventory")((_: unknown, { input }: { input: Parameters<typeof transferStock>[0] }, { admin }: AdminContext) =>
            transferStock(input, admin.id)),
        setLowStockThreshold: checkPermission("adjust-inventory")((_: unknown, { variantId, locationId, threshold = null }:
            { variantId: number; locationId: number; threshold?: number | null }) => setLowStockThreshold(variantId, locationId, threshold)),
    },
};
