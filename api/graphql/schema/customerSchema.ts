const customerSchema = `#graphql
    type CustomerAccount {
        id: Int!
        firstName: String!
        lastName: String!
        email: String!
        phoneCode: String
        phone: String
        profileImage: String
        verified: Boolean!
        isActive: Boolean!
        addresses: [CustomerAddress!]!
    }

    type CustomerAddress {
        id: Int!
        addressName: String!
        firstName: String!
        lastName: String!
        companyName: String
        addressLine1: String!
        addressLine2: String
        city: String!
        state: String
        postalCode: String
        countryCode: String!
        phoneCode: String
        phone: String
        isDefault: Boolean!
    }

    type CustomerConnection {
        data: [CustomerAccount!]!
        pageInfo: PageInfo!
    }

    input CreateCustomerInput {
        firstName: String!
        lastName: String!
        email: String!
        phoneCode: String
        phone: String
        profileImage: Upload
        password: String!
    }

    input UpdateCustomerInput {
        firstName: String!
        lastName: String!
        email: String!
        phoneCode: String
        phone: String
        profileImage: Upload
    }

    input CustomerAddressInput {
        addressName: String!
        firstName: String!
        lastName: String!
        companyName: String
        addressLine1: String!
        addressLine2: String
        city: String!
        state: String
        postalCode: String
        countryCode: String!
        phoneCode: String
        phone: String
    }

    extend type Query {
        getCustomers(search: String! = "", first: Int! = 10, after: Int): CustomerConnection!
        getCustomerForEdit(id: Int!): CustomerAccount!
    }

    extend type Mutation {
        createCustomer(input: CreateCustomerInput!): CustomerAccount!
        updateCustomer(id: Int!, input: UpdateCustomerInput!): CustomerAccount!
        setCustomerActive(id: Int!, isActive: Boolean!): CustomerAccount!
        deleteCustomer(id: Int!): Boolean!
        addCustomerAddress(customerId: Int!, input: CustomerAddressInput!): CustomerAddress!
        updateCustomerAddress(customerId: Int!, id: Int!, input: CustomerAddressInput!): CustomerAddress!
        makeDefaultCustomerAddress(customerId: Int!, id: Int!): CustomerAddress!
        deleteCustomerAddress(customerId: Int!, id: Int!): Boolean!
    }
`;

export default customerSchema;
