const roleSchema = `#graphql

type Permission {
    id: ID!
    module: String!
    name: String!
    slug: String!
}

type Role {
    id: ID!
    name: String!
    slug: String!
    description: String
    permissions: [Permission!]!
}

type Roles {
    data: [Role!]!
    pageInfo: PageInfo!
}

type Query {
    getRoles(
        id: Int
        first: Int = 10
        after: Int
        search: String
        sortBy: String = "createdAt"
        sortOrder: SortOrder = desc
    ): Roles!

    getPermissions: [Permission!]
}

type Mutation {
    createRole(
        name: String!
        description: String
        permissionIDs: [Int!]!
    ): Role

    updateRole(
        id: Int!
        name: String!
        description: String
        permissionIDs: [Int!]!
    ): Role

    deleteRole(id: Int!): String
}
    
`;

export default roleSchema;