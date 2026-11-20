import { verifyAccessToken } from "../lib/adminJwt.js";
import permissionService from "../services/permissionService.js";
import { defineAbility } from "../lib/ability.js";

/**
 * Middleware function for authentication.
 *
 * @param {Request} req - The request object.
 * @param {Response} res - The response object.
 * @param {NextFunction} next - The next function in the middleware chain.
 * @returns {Promise<void>} - A promise that resolves when the middleware is complete.
 */
export const authMiddleware = async (req: any) => {
    const token = req.cookies.adminAccessToken;

    if (!token) return null;

    const admin = verifyAccessToken(token) as any;

    const { permissions, isSuperAdmin } = await permissionService.getAdminPermissions(admin.id);

    const ability = defineAbility(
        permissions,
        isSuperAdmin
    );

    return {
        ...admin,
        permissions,
        isSuperAdmin,
        ability,
    };
};