import slugify from "slugify";
import prisma from "../lib/prisma.js";
import {
    CreateRoleArgs,
    DeleteRoleArgs,
    GetRoleArgs,
    UpdateRoleArgs,
} from "../types/roleType.js";
import { GraphQLResolveInfo } from "graphql";
import { getPrismaSelect } from "../utils/getPrismaSelect.js";
import { roleMappings } from "../graphql/mappings/roleMapping.js";

class RoleService {

    /**
     * Retrieves the roles with the specified ID.
     *
     * @param {GetRoleArgs} args - The arguments for retrieving the roles.
     * @param {GraphQLResolveInfo} info - The GraphQL resolve info.
     * @returns {Promise<Role[]>} - A promise that resolves to an array of roles.
     */
    async getRoles(
        {
            id,
            first = 10,
            after,
            search,
            sortBy = "createdAt",
            sortOrder = "desc",
        }: GetRoleArgs,
        context: any,
        info: GraphQLResolveInfo
    ) {
        const select = getPrismaSelect(info, "data", roleMappings);

        const where: any = {};

        if (!context.admin?.isSuperAdmin) {
            where.slug = {
                not: "super-admin",
            };
        }

        if (id) {
            where.id = id;
        }

        if (search) {
            where.OR = [
                {
                    name: {
                        contains: search,
                    },
                },
                {
                    description: {
                        contains: search,
                    },
                },
            ];
        }

        const roles = await prisma.role.findMany({
            where,
            take: first + 1,
            ...(after
                ? {
                    cursor: { id: after },
                    skip: 1,
                }
                : {}),
            orderBy: {
                [sortBy]: sortOrder,
            },
            select,
        });

        const hasNextPage = roles.length > first;

        if (hasNextPage) {
            roles.pop();
        }

        return {
            data: roles.map((role: any) => ({
                ...role,
                permissions:
                    role.rolePermissions?.map((rp: any) => rp.permission) ?? [],
            })),

            pageInfo: {
                hasNextPage,
                endCursor:
                    roles.length > 0
                        ? roles[roles.length - 1].id
                        : null,
            },
        };
    }

    /**
     * Retrieves all permissions.
     *
     * @returns {Promise<Permission[]>} - A promise that resolves to an array of permissions.
     */
    async getPermissions() {
        return await prisma.permission.findMany();
    }

    /**
     * Creates a new role.
     *
     * @param {CreateRoleArgs} args - The arguments for creating the role.
     * @param {GraphQLResolveInfo} info - The GraphQL resolve info.
     * @returns {Promise<Role>} - A promise that resolves to the created role.
     */
    async createRole(
        { name, description, permissionIDs, }: CreateRoleArgs,
        info: GraphQLResolveInfo
    ) {

        const select = getPrismaSelect(info, undefined, roleMappings);

        const slug = slugify(name, {
            lower: true,
            strict: true,
        });

        if (slug === "super-admin") {
            throw new Error("Super Admin role can only be created by the system.");
        }

        const exists = await prisma.role.findUnique({
            where: { slug },
        });

        if (exists) {
            throw new Error("Role already exists");
        }

        const role = await prisma.role.create({
            data: {
                name,
                slug,
                description,
                rolePermissions: {
                    create: permissionIDs.map((permissionId) => ({
                        permission: {
                            connect: {
                                id: Number(permissionId),
                            },
                        },
                    })),
                },
            },
            select
        }) as any;

        return {
            id: role.id,
            name: role.name,
            slug: role.slug,
            description: role.description,
            permissions: role.rolePermissions?.map((rp: any) => rp.permission) ?? [],
        };
    }

    /**
     * Updates an existing role.
     *
     * @param {UpdateRoleArgs} args - The arguments for updating the role.
     * @param {GraphQLResolveInfo} info - The GraphQL resolve info.
     * @returns {Promise<Role>} - A promise that resolves to the updated role.
     */
    async updateRole(
        { id, name, description, permissionIDs }: UpdateRoleArgs,
        info: GraphQLResolveInfo
    ) {

        const existingRole = await prisma.role.findUnique({
            where: {
                id: Number(id),
            },
        });

        if (!existingRole) {
            throw new Error("Role not found");
        }

        if (existingRole.slug === "super-admin") {
            throw new Error("Super Admin role cannot be updated.");
        }

        const select = getPrismaSelect(info, undefined, roleMappings);

        const slug = slugify(name, {
            lower: true,
            strict: true,
        });

        if (slug === "super-admin") {
            throw new Error("Super Admin is a reserved role.");
        }

        const role = await prisma.role.update({
            where: {
                id: Number(id),
            },
            data: {
                name,
                slug,
                description,

                rolePermissions: {
                    deleteMany: {},

                    create: permissionIDs.map((permissionId) => ({
                        permission: {
                            connect: {
                                id: Number(permissionId),
                            },
                        },
                    })),
                },
            },
            select,
        }) as any;

        return {
            id: role.id,
            name: role.name,
            slug: role.slug,
            description: role.description,
            permissions: role.rolePermissions?.map((rp: any) => rp.permission) ?? [],
        };
    }

    /**
     * Deletes a role with the specified ID.
     *
     * @param {DeleteRoleArgs} args - The arguments for deleting the role.
     * @returns {Promise<void>} - A promise that resolves when the role is successfully deleted.
     */
    async deleteRole({ id }: DeleteRoleArgs) {

        const exists = await prisma.role.findUnique({
            where: {
                id: Number(id),
            },
        });

        if (!exists) {
            throw new Error("Role not found");
        }

        if (exists.slug === "super-admin") {
            throw new Error("Super Admin role cannot be deleted.");
        }

        await prisma.role.delete({
            where: {
                id: Number(id),
            },
        });

        return "Role deleted successfully";
    }
}

export default new RoleService();