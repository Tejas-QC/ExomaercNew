import { gql } from "@apollo/client";

const customerFields = gql`
    fragment CustomerFields on CustomerAccount {
        id firstName lastName email phoneCode phone verified isActive
    }
`;

export const GET_CUSTOMERS = gql`
    query GetCustomers($search: String!, $first: Int!, $after: Int) {
        getCustomers(search: $search, first: $first, after: $after) {
            data { ...CustomerFields }
            pageInfo { hasNextPage endCursor }
        }
    }
    ${customerFields}
`;

export const GET_CUSTOMER_FOR_EDIT = gql`
    query GetCustomerForEdit($id: Int!) {
        getCustomerForEdit(id: $id) {
            ...CustomerFields
            profileImage
            addresses {
                id addressName firstName lastName companyName addressLine1 addressLine2
                city state postalCode countryCode phoneCode phone isDefault
            }
        }
    }
    ${customerFields}
`;

export const CREATE_CUSTOMER = gql`
    mutation CreateCustomer($input: CreateCustomerInput!) {
        createCustomer(input: $input) { id }
    }
`;

export const UPDATE_CUSTOMER = gql`
    mutation UpdateCustomer($id: Int!, $input: UpdateCustomerInput!) {
        updateCustomer(id: $id, input: $input) { id }
    }
`;

export const SET_CUSTOMER_ACTIVE = gql`
    mutation SetCustomerActive($id: Int!, $isActive: Boolean!) {
        setCustomerActive(id: $id, isActive: $isActive) { id }
    }
`;

export const DELETE_CUSTOMER = gql`
    mutation DeleteCustomer($id: Int!) { deleteCustomer(id: $id) }
`;

export const ADD_CUSTOMER_ADDRESS = gql`
    mutation AddCustomerAddress($customerId: Int!, $input: CustomerAddressInput!) {
        addCustomerAddress(customerId: $customerId, input: $input) { id }
    }
`;

export const UPDATE_CUSTOMER_ADDRESS = gql`
    mutation UpdateCustomerAddress($customerId: Int!, $id: Int!, $input: CustomerAddressInput!) {
        updateCustomerAddress(customerId: $customerId, id: $id, input: $input) { id }
    }
`;

export const MAKE_DEFAULT_ADDRESS = gql`
    mutation MakeDefaultCustomerAddress($customerId: Int!, $id: Int!) {
        makeDefaultCustomerAddress(customerId: $customerId, id: $id) { id }
    }
`;

export const DELETE_CUSTOMER_ADDRESS = gql`
    mutation DeleteCustomerAddress($customerId: Int!, $id: Int!) {
        deleteCustomerAddress(customerId: $customerId, id: $id)
    }
`;
