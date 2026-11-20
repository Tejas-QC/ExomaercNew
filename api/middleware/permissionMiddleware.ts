import { GraphQLError } from "graphql";

/**
 * Checks if a user has a specific permission.
 *
 * @param {number} userId - The ID of the user.
 * @param {number} permissionId - The ID of the permission.
 * @returns {Promise<boolean>} - A promise that resolves to `true` if the user has the permission, `false` otherwise.
 */
export const checkPermission = (...permissions: string[]) => (resolver: Function) => {
    return async (parent: any, args: any, context: any, info: any) => {

        if (!context.admin || !context.admin.ability) {
            throw new GraphQLError("Unauthorized", {
                extensions: {
                    code: "UNAUTHENTICATED",
                },
            });
        }

        const hasPermission = permissions.some((permission) =>
            context.admin.ability.can(permission, "all")
        );

        if (!hasPermission) {
            throw new GraphQLError("Forbidden", {
                extensions: {
                    code: "FORBIDDEN",
                },
            });
        }

        return resolver(parent, args, context, info);
    };
};
/** Restricts changes to the role definitions and role assignments to Super Admins. */
export function requireSuperAdmin(admin: { isSuperAdmin: boolean }) {
    if (!admin.isSuperAdmin) {
        throw new GraphQLError("Only a Super Admin can manage roles.", { extensions: { code: "FORBIDDEN" } });
    }
}
