import prisma from "../lib/prisma.js";

class PermissionService {

    /**
     * Retrieves the permissions for the admin with the specified ID.
     *
     * @param {number} adminId - The ID of the admin.
     * @returns {Promise<Permission[]>} - A promise that resolves to an array of permissions for the admin.
     */
    async getAdminPermissions(adminId: number) {
        const admin = await prisma.admin.findUnique({
            where: {
                id: adminId,
            },
            select: {
                adminRoles: {
                    select: {
                        role: {
                            select: {
                                slug: true,
                                rolePermissions: {
                                    select: {
                                        permission: {
                                            select: {
                                                slug: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        if (!admin) {
            return {
                permissions: [],
                isSuperAdmin: false,
            };
        }

        const isSuperAdmin = admin.adminRoles.some(
            (adminRole) => adminRole.role.slug === "super-admin"
        );

        const permissions = [
            ...new Set(
                admin.adminRoles.flatMap((adminRole) =>
                    adminRole.role.rolePermissions.map(
                        (rolePermission) => rolePermission.permission.slug
                    )
                )
            ),
        ];

        return {
            permissions,
            isSuperAdmin,
        };
    }
}

export default new PermissionService();