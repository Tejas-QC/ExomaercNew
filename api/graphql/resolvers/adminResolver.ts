import { adminService } from "../../services/adminService.js";
import { checkPermission, requireSuperAdmin } from "../../middleware/permissionMiddleware.js";
import prisma from "../../lib/prisma.js";

type AdminContext = { admin: { id: number; isSuperAdmin: boolean } };

const adminResolver = {
    Query: {
        getAdmins: checkPermission("list-admins")(
            (_: unknown, args: { search: string; first: number; after?: number }, context: AdminContext) =>
                adminService.list(context.admin.id, args.search, args.first, args.after),
        ),
        getAdminForEdit: checkPermission("edit-admins")(
            (_: unknown, { id }: { id: number }, context: AdminContext) =>
                adminService.getForEdit(context.admin.id, id),
        ),
        getAssignableAdminRoles: checkPermission("add-admins", "edit-admins")(
            (_: unknown, __: unknown, context: AdminContext) => {
                requireSuperAdmin(context.admin);
                return prisma.role.findMany({
                    orderBy: { name: "asc" },
                    select: { id: true, slug: true, name: true },
                });
            },
        ),
    },
    Mutation: {
        createAdmin: checkPermission("add-admins")(
            (_: unknown, { input }: { input: Parameters<typeof adminService.create>[1] }, context: AdminContext) =>
                adminService.create(context.admin.id, input),
        ),
        updateAdmin: checkPermission("edit-admins")(
            (_: unknown, args: { id: number; input: Parameters<typeof adminService.update>[2] }, context: AdminContext) =>
                adminService.update(context.admin.id, args.id, args.input),
        ),
        deleteAdmin: checkPermission("delete-admins")(
            (_: unknown, { id }: { id: number }, context: AdminContext) =>
                adminService.remove(context.admin.id, id),
        ),
        setAdminActive: checkPermission("edit-admins")(
            (_: unknown, args: { id: number; isActive: boolean }, context: AdminContext) =>
                adminService.setActive(context.admin.id, args.id, args.isActive),
        ),
    },
};

export default adminResolver;
