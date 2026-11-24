const customerAccountSchema = `#graphql
    input CustomerProfileInput {
        firstName: String!
        lastName: String!
        phoneCode: String
        phone: String
    }

    extend type Query {
        customerMe: CustomerAccount
    }

    extend type Mutation {
        customerRegister(input: CreateCustomerInput!): Boolean!
        customerRequestVerification(email: String!): Boolean!
        customerVerifyEmail(token: String!, password: String!): Boolean!
        customerRequestPasswordReset(email: String!): Boolean!
        customerResetPassword(token: String!, password: String!): Boolean!
        customerLogin(email: String!, password: String!): Boolean!
        customerRefresh: Boolean!
        customerLogout: Boolean!
        updateMyCustomerProfile(input: CustomerProfileInput!): CustomerAccount!
        addMyCustomerAddress(input: CustomerAddressInput!): CustomerAddress!
        updateMyCustomerAddress(id: Int!, input: CustomerAddressInput!): CustomerAddress!
        makeDefaultMyCustomerAddress(id: Int!): CustomerAddress!
        deleteMyCustomerAddress(id: Int!): Boolean!
    }
`;

export default customerAccountSchema;
