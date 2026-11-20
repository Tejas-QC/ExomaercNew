import { gql } from "@apollo/client";

export const GET_ROLES = gql`
    query GetRoles(
        $first: Int
        $after: Int
        $search: String
        $sortBy: String
        $sortOrder: SortOrder
    ) {
        getRoles(
            first: $first, 
            after: $after, 
            search: $search, 
            sortBy: $sortBy, 
            sortOrder: $sortOrder
        ) {
            data {
                id
                name
                slug
                description
                permissions {
                    id
                    name
                }
            }
            pageInfo {
                hasNextPage
                endCursor
            }
        }
    }
`;

export const GET_ROLE = gql`
    query GetRoles($id: Int) {
        getRoles(id: $id) {
            data {
                id
                name
                slug
                description
                permissions {
                    id
                    module
                    name
                }
            }
        }
    }
`;

export const GET_ROLES_FOR_SELECT = gql`
    query GetRoles {
        getRoles {
            data {
                id
                name
            }
        }
    }
`;

export const GET_PERMISSIONS = gql`
    query GetPermissions {
        getPermissions {
            id
            module
            name
        }
    }
`;