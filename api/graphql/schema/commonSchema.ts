const commonSchema = `#graphql

scalar Upload

scalar BigInt

enum SortOrder {
    asc
    desc
}

type PageInfo {
    hasNextPage: Boolean!
    endCursor: Int
}

`;

export default commonSchema;