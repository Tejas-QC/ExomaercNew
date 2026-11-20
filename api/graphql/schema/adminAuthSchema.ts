const adminAuthSchema = `#graphql

type AuthAdmin {
    id: ID!
    firstName: String!
    lastName: String!
    email: String!
    profileImage: String
    isActive: Boolean!
    isSuperAdmin: Boolean
    permissions: [String!]!
}

type AuthResponse {
    success: Boolean!
    message: String!
    admin: AuthAdmin
}

type Mutation {

    adminLogin(
        email: String!,
        password: String!
    ): AuthResponse

    adminRefreshToken: AuthResponse

    adminLogout: String

    adminChangePassword(
        currentPassword: String!
        newPassword: String!
        confirmPassword: String!
    ): String

    adminUpdateProfile(
        firstName: String!
        lastName: String!
        email: String!
        profileImage: Upload
    ): AuthResponse
}

`;

export default adminAuthSchema;