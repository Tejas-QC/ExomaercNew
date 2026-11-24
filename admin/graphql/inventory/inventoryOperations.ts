import { gql } from "@apollo/client";

export type StockLocation = { id: number; code: string; name: string; description: string | null; isActive: boolean };
export type StockRow = {
    id: number; productId: number; productName: string; sku: string; barcode: string | null;
    onHandQuantity: number; reservedQuantity: number; sellableQuantity: number; lowStockThreshold: number | null;
};
export type StockMovement = {
    id: number; sku: string; productName: string; locationName: string; movementType: string;
    onHandDelta: number; reservedDelta: number; onHandAfter: number; reservedAfter: number;
    reason: string | null; reference: string | null; performedBy: string | null; createdAt: string;
};

export const STOCK_LOCATIONS = gql`query StockLocations { stockLocations { id code name description isActive } }`;
export const INVENTORY_STOCK = gql`
    query InventoryStock($locationId: Int!, $variantId: Int, $search: String!, $level: StockLevel, $first: Int!, $after: Int) {
        inventoryStock(locationId: $locationId, variantId: $variantId, search: $search, level: $level, first: $first, after: $after) {
            data { id productId productName sku barcode onHandQuantity reservedQuantity sellableQuantity lowStockThreshold }
            pageInfo { hasNextPage endCursor }
        }
    }
`;
export const STOCK_HISTORY = gql`
    query StockHistory($locationId: Int, $search: String!, $type: InventoryMovementType, $from: String, $to: String, $first: Int!, $after: Int) {
        inventoryHistory(locationId: $locationId, search: $search, type: $type, from: $from, to: $to, first: $first, after: $after) {
            data { id sku productName locationName movementType onHandDelta reservedDelta onHandAfter reservedAfter reason reference performedBy createdAt }
            pageInfo { hasNextPage endCursor }
        }
    }
`;
export const DELETE_LOCATION = gql`mutation DeleteStockLocation($id: Int!) { deleteStockLocation(id: $id) }`;
export const SAVE_LOCATION = gql`mutation SaveStockLocation($input: StockLocationInput!) { saveStockLocation(input: $input) { id } }`;
export const ADJUST_STOCK = gql`mutation AdjustStock($input: StockChangeInput!) { adjustStock(input: $input) }`;
export const TRANSFER_STOCK = gql`mutation TransferStock($input: StockTransferInput!) { transferStock(input: $input) }`;
export const SET_THRESHOLD = gql`
    mutation SetLowStockThreshold($variantId: Int!, $locationId: Int!, $threshold: Int) {
        setLowStockThreshold(variantId: $variantId, locationId: $locationId, threshold: $threshold)
    }
`;

export type VariantStockPolicy = "IN_STOCK" | "OUT_OF_STOCK" | "BACKORDER";
export type VariantStock = {
    policy: VariantStockPolicy; sellableQuantity: number;
    locations: { id: number; name: string; code: string; onHand: number; reserved: number; sellableQuantity: number }[];
};
export const VARIANT_STOCK = gql`
    query VariantStock($variantId: Int!) { variantStock(variantId: $variantId) { policy sellableQuantity locations { id name code onHand reserved sellableQuantity } } }
`;
export const SET_VARIANT_STOCK_POLICY = gql`
    mutation SetVariantStockPolicy($variantId: Int!, $policy: VariantStockPolicy!) {
        setVariantStockPolicy(variantId: $variantId, policy: $policy)
    }
`;
