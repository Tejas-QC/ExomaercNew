import { gql } from "@apollo/client";

const STAFF_FIELDS = gql`
    fragment StaffFields on StaffAdmin {
        id
        firstName
        lastName
        email
        isActive
        roles { id slug name }
    }
`;

export const GET_ADMINS = gql`
    query GetAdmins($search: String!, $first: Int!, $after: Int) {
        getAdmins(search: $search, first: $first, after: $after) {
            data { ...StaffFields }
            pageInfo { hasNextPage endCursor }
        }
    }
    ${STAFF_FIELDS}
`;

export const GET_ADMIN_FOR_EDIT = gql`
    query GetAdminForEdit($id: Int!) {
        getAdminForEdit(id: $id) { ...StaffFields }
    }
    ${STAFF_FIELDS}
`;

export const GET_ASSIGNABLE_ROLES = gql`
    query GetAssignableAdminRoles {
        getAssignableAdminRoles { id slug name }
    }
`;

export const CREATE_ADMIN = gql`
    mutation CreateAdmin($input: CreateStaffInput!) {
        createAdmin(input: $input) { id }
    }
`;

export const UPDATE_ADMIN = gql`
    mutation UpdateAdmin($id: Int!, $input: UpdateStaffInput!) {
        updateAdmin(id: $id, input: $input) { id }
    }
`;

export const SET_ADMIN_ACTIVE = gql`
    mutation SetAdminActive($id: Int!, $isActive: Boolean!) {
        setAdminActive(id: $id, isActive: $isActive) { id }
    }
`;

export const DELETE_ADMIN = gql`
    mutation DeleteAdmin($id: Int!) {
        deleteAdmin(id: $id)
    }
`;
