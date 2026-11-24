export default `#graphql
    enum StockLevel { IN_STOCK LOW OUT }
    enum StockChangeType { OPENING RECEIPT ADJUSTMENT }
    enum InventoryMovementType { OPENING RECEIPT ADJUSTMENT TRANSFER_OUT TRANSFER_IN RESERVE RELEASE EXPIRE COMMIT }
    type StockLocation { id: Int! code: String! name: String! description: String isActive: Boolean! }
    type StockRow {
        id: Int!
        productId: Int!
        productName: String!
        sku: String!
        barcode: String
        onHandQuantity: Int!
        reservedQuantity: Int!
        availableQuantity: Int!
        lowStockThreshold: Int
    }
    type StockMovementRow {
        id: Int!
        sku: String!
        productName: String!
        locationName: String!
        movementType: InventoryMovementType!
        onHandDelta: Int!
        reservedDelta: Int!
        onHandAfter: Int!
        reservedAfter: Int!
        reason: String
        reference: String
        performedBy: String
        createdAt: String!
    }
    type StockPage { data: [StockRow!]! pageInfo: PageInfo! }
    type StockHistoryPage { data: [StockMovementRow!]! pageInfo: PageInfo! }
    input StockLocationInput { id: Int code: String! name: String! description: String isActive: Boolean! }
    input StockChangeInput {
        variantId: Int!
        locationId: Int!
        movementType: StockChangeType!
        quantity: Int!
        reason: String
        reference: String
        operationKey: String!
    }
    input StockTransferInput {
        variantId: Int!
        fromLocationId: Int!
        toLocationId: Int!
        quantity: Int!
        reason: String
        operationKey: String!
    }
    extend type Query {
        stockLocations: [StockLocation!]!
        inventoryStock(locationId: Int!, search: String! = "", level: StockLevel, first: Int! = 10, after: Int): StockPage!
        inventoryHistory(locationId: Int, search: String! = "", type: InventoryMovementType, from: String, to: String, first: Int! = 10, after: Int): StockHistoryPage!
    }
    extend type Mutation {
        deleteStockLocation(id: Int!): Boolean!
        saveStockLocation(input: StockLocationInput!): StockLocation!
        adjustStock(input: StockChangeInput!): Int!
        transferStock(input: StockTransferInput!): Int!
        setLowStockThreshold(variantId: Int!, locationId: Int!, threshold: Int): Boolean!
    }
`;
