import { gql } from "@apollo/client";

export const CREATE_ROLE = gql`
    mutation CreateRole(
        $name: String!
        $description: String
        $permissionIDs: [Int!]!
    ) {
        createRole(
            name: $name, 
            description: $description,
            permissionIDs: $permissionIDs
        ) {
            id
        }
    }
`;

export const UPDATE_ROLE = gql`
    mutation UpdateRole(
        $id: Int!
        $name: String!
        $description: String
        $permissionIDs: [Int!]!
    ) {
        updateRole(
            id: $id
            name: $name
            description: $description
            permissionIDs: $permissionIDs
        ) {
            id
        }
    }
`;

export const DELETE_ROLE = gql`
    mutation DeleteRole($id: Int!) {
        deleteRole(id: $id)
    }
`;