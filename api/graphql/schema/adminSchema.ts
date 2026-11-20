const adminSchema = `#graphql
    type StaffAdmin {
        id: Int!
        firstName: String!
        lastName: String!
        email: String!
        isActive: Boolean!
        roles: [StaffRole!]!
    }

    type StaffRole {
        id: Int!
        slug: String!
        name: String!
    }

    type StaffConnection {
        data: [StaffAdmin!]!
        pageInfo: PageInfo!
    }

    input CreateStaffInput {
        firstName: String!
        lastName: String!
        email: String!
        password: String!
        roleIds: [Int!]
    }

    input UpdateStaffInput {
        firstName: String!
        lastName: String!
        email: String!
        roleIds: [Int!]
    }

    extend type Query {
        getAdmins(search: String! = "", first: Int! = 20, after: Int): StaffConnection!
        getAdminForEdit(id: Int!): StaffAdmin!
        getAssignableAdminRoles: [StaffRole!]!
    }

    extend type Mutation {
        createAdmin(input: CreateStaffInput!): StaffAdmin!
        updateAdmin(id: Int!, input: UpdateStaffInput!): StaffAdmin!
        deleteAdmin(id: Int!): Boolean!
        setAdminActive(id: Int!, isActive: Boolean!): StaffAdmin!
    }
`;

export default adminSchema;
